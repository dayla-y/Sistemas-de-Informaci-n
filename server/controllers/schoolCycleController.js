import { SchoolCycleModel } from '../models/schoolCycle.js';

export const listCycles = async (_req, res) => {
  const cycles = await SchoolCycleModel.listAll();
  res.json({ cycles });
};

export const createCycle = async (req, res) => {
  try {
    const { name, start_date, end_date } = req.body;
    if (!name || !start_date || !end_date) {
      return res.status(400).json({ message: 'Nombre, fecha inicio y fin son obligatorios' });
    }
    const created = await SchoolCycleModel.create({ name, start_date, end_date });
    res.status(201).json({ message: 'Ciclo creado', ...created });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Ya existe un ciclo con ese nombre' });
    }
    res.status(500).json({ message: 'Error en el servidor' });
  }
};