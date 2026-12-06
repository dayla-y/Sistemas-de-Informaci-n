import { ChildModel } from '../models/child.js';

const MAX_AGE_YEARS = 4;

function validateChild({ first_name, last_name, birth_date, gender }) {
  if (!first_name || !last_name || !birth_date || !gender) {
    return 'Nombre, apellidos, fecha de nacimiento y género son obligatorios';
  }
  const b = new Date(birth_date);
  if (isNaN(b)) return 'Fecha de nacimiento inválida';

  const today = new Date();
  const ageMonths = (today.getFullYear() - b.getFullYear()) * 12
    + (today.getMonth() - b.getMonth());
  if (ageMonths < 0) return 'La fecha no puede ser futura';
  if (ageMonths > MAX_AGE_YEARS * 12) {
    return `Solo se aceptan niños de hasta ${MAX_AGE_YEARS} años`;
  }
  return null;
}

export const createChild = async (req, res) => {
  try {
    const err = validateChild(req.body);
    if (err) return res.status(400).json({ message: err });

    const { first_name, last_name, birth_date, gender, allergies, medical_notes } = req.body;
    const child = await ChildModel.create({
      first_name, last_name, birth_date, gender,
      allergies, medical_notes, created_by: req.user.id
    });
    await logAction({
    userId: req.user.id,
    actionType: 'crear',
    entityType: 'niño',
    entityId: child.id,
    description: `Dio de alta al niño ${first_name} ${last_name}`
  });
    return res.status(201).json({ message: 'Niño registrado', child });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const listChildren = async (req, res) => {
  try {
    const children = await ChildModel.listAll();
    res.json({ children });
  } catch (e) {
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const getChild = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.id);
    if (!child) return res.status(404).json({ message: 'No encontrado' });
    res.json({ child });
  } catch (e) {
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const updateChild = async (req, res) => {
  try {
    const child = await ChildModel.update(req.params.id, req.body);
    if (!child) return res.status(400).json({ message: 'Nada para actualizar' });
    const updated = await ChildModel.findById(req.params.id);
    res.json({ message: 'Actualizado', child: updated });
  } catch (e) {
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const dischargeChild = async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason || !reason.trim()) {
      return res.status(400).json({ message: 'El motivo de baja es obligatorio' });
    }
    
    await ChildModel.discharge(req.params.id, reason.trim(), req.user.id);
    res.json({ message: 'Baja registrada' });
  } catch (e) {
    if (e.message === 'El niño ya está dado de baja' || e.message === 'Niño no encontrado') {
      return res.status(409).json({ message: e.message });
    }
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
  const child = await ChildModel.findById(req.params.id);
  
    await logAction({
      userId: req.user.id,
      actionType: 'eliminar',
      entityType: 'niño',
      entityId: req.params.id,
      description: `Dio de baja al niño ${child.first_name} ${child.last_name}. Motivo: ${reason.trim()}`
    });
    // Función para validar CURP
    const isValidCURP = (curp) => {
      if (!curp) return true; // Si es opcional
      const regex = /^([A-Z][AEIOUX][A-Z]{2}\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[HM](?:AS|B[CS]|C[CLMSH]|DF|GT|GR|HG|JC|MC|MN|MS|NT|NL|OC|PL|QT|QR|SP|SL|SR|TC|TS|TL|VZ|YN|ZS|NE)[B-DF-HJ-NP-TV-Z]{3}[A-Z\d]\d)$/i;
      return regex.test(curp.toUpperCase());
    };

    if (req.body.curp && !isValidCURP(req.body.curp)) {
      return res.status(400).json({ message: 'El formato del CURP es inválido' });
    }
};