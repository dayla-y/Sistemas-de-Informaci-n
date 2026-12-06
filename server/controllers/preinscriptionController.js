import { PreinscriptionModel } from '../models/preinscription.js';
import { ChildModel } from '../models/child.js';
import { pool } from '../config/db.js';

export const createPreinscription = async (req, res) => {
  try {
    const {
      first_name, last_name, birth_date, gender,
      expected_birth_date, is_born,
      guardian_name, guardian_phone, guardian_email, notes
    } = req.body;

    if (!guardian_name || !guardian_phone) {
      return res.status(400).json({ message: 'Nombre y teléfono del tutor son obligatorios' });
    }

    const isPrenatal = is_born === false || is_born === 0;

    if (isPrenatal) {
      if (!expected_birth_date) {
        return res.status(400).json({ message: 'La fecha probable de parto es obligatoria' });
      }
    } else {
      if (!first_name || !last_name || !birth_date || !gender) {
        return res.status(400).json({ message: 'Faltan datos del niño (nombre, fecha de nacimiento, género)' });
      }
    }

    const pre = await PreinscriptionModel.create({
      first_name: isPrenatal ? null : first_name,
      last_name: isPrenatal ? null : last_name,
      birth_date: isPrenatal ? null : birth_date,
      gender: isPrenatal ? null : gender,
      expected_birth_date: isPrenatal ? expected_birth_date : null,
      is_born: isPrenatal ? 0 : 1,
      guardian_name,
      guardian_phone,
      guardian_email: guardian_email || null,
      notes: notes || null
    });

    res.status(201).json({ message: 'Preinscripción registrada', preinscription: pre });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const listPreinscriptions = async (req, res) => {
  try {
    const { status } = req.query;
    const items = await PreinscriptionModel.list(status);
    res.json({ preinscriptions: items });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const completeBirth = async (req, res) => {
  try {
    const { id } = req.params;
    const { first_name, last_name, birth_date, gender } = req.body;

    if (!first_name || !last_name || !birth_date || !gender) {
      return res.status(400).json({ message: 'Todos los datos del bebé son obligatorios' });
    }

    await pool.query(
      `UPDATE preinscriptions 
       SET first_name = ?, last_name = ?, birth_date = ?, gender = ?, is_born = 1, status = 'pendiente' 
       WHERE id = ? AND is_born = 0`,
      [first_name, last_name, birth_date, gender, id]
    );

    res.json({ message: 'Nacimiento registrado. La preinscripción ya puede ser aprobada.' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const approvePreinscription = async (req, res) => {
  try {
    const pre = await PreinscriptionModel.findById(req.params.id);
    if (!pre) return res.status(404).json({ message: 'No encontrada' });
    
    if (pre.is_born === 0) {
      return res.status(400).json({ message: 'No se puede aprobar a un bebé que aún no ha nacido.' });
    }

    if (pre.status !== 'pendiente') {
      return res.status(409).json({ message: 'Esta preinscripción ya fue procesada' });
    }

    await PreinscriptionModel.approve(req.params.id, req.user.id);

    const child = await ChildModel.create({
      first_name: pre.first_name, 
      last_name: pre.last_name,
      birth_date: pre.birth_date, 
      gender: pre.gender,
      allergies: null, 
      medical_notes: pre.notes,
      created_by: req.user.id
    });

    res.json({ message: 'Preinscripción aprobada y niño dado de alta', child });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const rejectPreinscription = async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason) return res.status(400).json({ message: 'Motivo requerido' });
    await PreinscriptionModel.reject(req.params.id, req.user.id, reason);
    res.json({ message: 'Preinscripción rechazada' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};