import { ClassroomChangeRequestModel } from '../models/classroomChangeRequest.js';
import { ClassroomModel } from '../models/classroom.js';
import { ClassroomStudentModel } from '../models/classroomStudent.js';
import { ChildModel } from '../models/child.js';
import { validateChildForClassroom } from '../utils/classroomAssignment.js';

export const createChangeRequest = async (req, res) => {
  try {
    const { child_id, to_classroom_id, reason } = req.body;

    if (!child_id || !to_classroom_id || !reason || !reason.trim()) {
      return res.status(400).json({
        message: 'Menor, salón destino y motivo son obligatorios',
      });
    }

    const child = await ChildModel.findById(child_id);
    if (!child) return res.status(404).json({ message: 'Menor no encontrado' });
    if (child.status === 'baja') {
      return res.status(409).json({ message: 'El menor está dado de baja' });
    }

    const toClassroom = await ClassroomModel.findById(to_classroom_id);
    if (!toClassroom) return res.status(404).json({ message: 'Salón destino no encontrado' });

    // Validaciones de categoría / capacidad / ya está en ese salón
    const v = await validateChildForClassroom(child, toClassroom);
    if (!v.ok) return res.status(v.status).json({ message: v.reason });

    // Evita múltiples solicitudes pendientes para el mismo niño
    const pending = await ClassroomChangeRequestModel.hasPendingForChild(child_id);
    if (pending) {
      return res.status(409).json({
        message: 'Ya existe una solicitud de cambio pendiente para este menor',
      });
    }

    const fromClassroomId = v.current?.classroom_id || null;

    const { id } = await ClassroomChangeRequestModel.create({
      child_id,
      from_classroom_id: fromClassroomId,
      to_classroom_id,
      requested_by: req.user.id,
      reason: reason.trim(),
    });

    res.status(201).json({ message: 'Solicitud de cambio enviada', requestId: id });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
  
  // LOG
  await logAction({
    userId: req.user.id,
    actionType: 'solicitar',
    entityType: 'cambio_salon',
    entityId: id,
    description: `Solicitó cambio de salón para ${child.first_name} ${child.last_name} hacia el salón ${toClassroom.code}. Motivo: ${reason}`
  });
};

export const listChangeRequests = async (req, res) => {
  try {
    const { status, childId } = req.query;
    const requests = await ClassroomChangeRequestModel.list({ status, childId });
    res.json({ requests });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }

};

export const approveChangeRequest = async (req, res) => {
  try {
    const request = await ClassroomChangeRequestModel.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Solicitud no encontrada' });
    if (request.status !== 'pendiente') {
      return res.status(409).json({ message: 'La solicitud ya fue revisada' });
    }

    const child = await ChildModel.findById(request.child_id);
    if (!child) return res.status(404).json({ message: 'Menor no encontrado' });
    if (child.status === 'baja') {
      return res.status(409).json({ message: 'El menor está dado de baja' });
    }

    const toClassroom = await ClassroomModel.findById(request.to_classroom_id);
    if (!toClassroom) return res.status(404).json({ message: 'Salón destino no encontrado' });

    // Revalidamos TODO al momento de aprobar (la capacidad pudo cambiar)
    const v = await validateChildForClassroom(child, toClassroom);
    if (!v.ok) {
      return res.status(v.status).json({
        message: `No se puede aprobar: ${v.reason}`,
      });
    }

    // TODO: Ejecutamos el movimiento y aprobamos en secuencia.
    // Para atomicidad total, esto debería ir en una sola transacción;
    await ClassroomStudentModel.moveToClassroom({
      child_id: child.id,
      to_classroom_id: toClassroom.id,
      assigned_by: req.user.id,
      notes: `Cambio aprobado (solicitud #${request.id})`,
    });

    await ClassroomChangeRequestModel.approve(request.id, req.user.id);

    res.json({ message: 'Solicitud aprobada y menor reasignado' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
    // LOG
    await logAction({
      userId: req.user.id,
      actionType: 'aprobar',
      entityType: 'cambio_salon',
      entityId: request.id,
      description: `Aprobó el cambio de salón de ${child.first_name} ${child.last_name} desde ${request.from_code || 'Ninguno'} hacia ${request.to_code}`
    });

    res.json({ message: 'Solicitud aprobada y menor reasignado' });
};

export const rejectChangeRequest = async (req, res) => {
  try {
    const { reason } = req.body;
    const requestId = req.params.id;

    if (!reason || !reason.trim()) {
      return res.status(400).json({ message: 'El motivo de rechazo es obligatorio' });
    }

    const request = await ClassroomChangeRequestModel.findById(requestId);
    if (!request) return res.status(404).json({ message: 'Solicitud no encontrada' });
    if (request.status !== 'pendiente') {
      return res.status(409).json({ message: 'La solicitud ya fue revisada' });
    }

    await ClassroomChangeRequestModel.reject(requestId, req.user.id, reason.trim());
    res.json({ message: 'Solicitud rechazada' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
    // LOG
    await logAction({
      userId: req.user.id,
      actionType: 'rechazar',
      entityType: 'cambio_salon',
      entityId: request.id,
      description: `Rechazó el cambio de salón de ${request.first_name} ${request.last_name} hacia ${request.to_code}. Motivo: ${reason}`
    });

    res.json({ message: 'Solicitud rechazada' });
};