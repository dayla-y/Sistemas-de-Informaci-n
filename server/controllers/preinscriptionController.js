import { PreinscriptionModel } from '../models/preinscription.js';
import { ChildModel } from '../models/child.js';
import { pool } from '../config/db.js';

export const createPreinscription = async (req, res) => {
  try {
    const { 
      first_name, last_name, birth_date, gender, expected_birth_date, is_born,
      guardian_name, guardian_phone, guardian_email, notes 
    } = req.body;

    if (!guardian_name || !guardian_phone) {
      return res.status(400).json({ message: 'Nombre y teléfono del tutor son obligatorios' });
    }

    // Si el bebé YA nació, validamos que tenga nombre y fecha real
    if (is_born !== false) {
      if (!first_name || !last_name || !birth_date || !gender) {
        return res.status(400).json({ message: 'Nombre, fecha de nacimiento y género son obligatorios para niños nacidos' });
      }
    } else {
      // Si NO ha nacido, requerimos la fecha probable de parto
      if (!expected_birth_date) {
        return res.status(400).json({ message: 'La fecha probable de parto es obligatoria para bebés en gestación' });
      }
    }

    const pre = await PreinscriptionModel.create({
      first_name: is_born !== false ? first_name : null,
      last_name: is_born !== false ? last_name : null,
      birth_date: is_born !== false ? birth_date : null,
      gender: is_born !== false ? gender : null,
      expected_birth_date: is_born === false ? expected_birth_date : null,
      is_born: is_born !== false ? 1 : 0,
      guardian_name,
      guardian_phone,
      guardian_email: guardian_email || null,
      notes: notes || null,
      status: is_born === false ? 'esperando_nacimiento' : 'pendiente'
    });

    res.status(201).json({ message: 'Preinscripción registrada', preinscription: pre });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

// Nueva función: Actualizar preinscripción cuando el bebé nace
export const completeBirth = async (req, res) => {
  try {
    const { id } = req.params;
    const { first_name, last_name, birth_date, gender } = req.body;

    if (!first_name || !last_name || !birth_date || !gender) {
      return res.status(400).json({ message: 'Todos los datos del bebé son obligatorios para completar el registro' });
    }

    // 1. Actualizamos la preinscripción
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

// Aprobación (sin cambios significativos, pero asegurando que ya nació)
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