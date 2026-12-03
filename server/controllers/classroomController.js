import { ClassroomModel } from '../models/classroom.js';
import { AgeCategoryModel } from '../models/ageCategory.js';
import { SchoolCycleModel } from '../models/schoolCycle.js';

export const listClassrooms = async (req, res) => {
  try {
    const { cycleId, categoryId } = req.query;
    const classrooms = await ClassroomModel.list({ cycleId, categoryId });
    res.json({ classrooms });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const createClassroom = async (req, res) => {
  try {
    const { code, name, age_category_id, cycle_id, capacity, notes } = req.body;

    if (!code || !name || !age_category_id || !cycle_id) {
      return res.status(400).json({
        message: 'Código, nombre, categoría de edad y ciclo son obligatorios',
      });
    }

    const cycle = await SchoolCycleModel.findById(cycle_id);
    if (!cycle) return res.status(404).json({ message: 'Ciclo no encontrado' });

    const category = await AgeCategoryModel.findByCode(
      (await AgeCategoryModel.listAll()).find(c => c.id === Number(age_category_id))?.code || ''
    );
    if (!category) return res.status(404).json({ message: 'Categoría de edad inválida' });

    const { id } = await ClassroomModel.create({
      code,
      name,
      age_category_id,
      cycle_id,
      capacity: capacity || 10,
      notes,
      created_by: req.user.id,
    });

    const classroom = await ClassroomModel.findById(id);
    res.status(201).json({ message: 'Salón creado', classroom });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Ya existe un salón con ese código en ese ciclo' });
    }
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const updateClassroom = async (req, res) => {
  try {
    const updated = await ClassroomModel.update(req.params.id, req.body);
    if (!updated) return res.status(400).json({ message: 'Nada para actualizar' });
    const classroom = await ClassroomModel.findById(req.params.id);
    res.json({ message: 'Salón actualizado', classroom });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const listClassroomStudents = async (req, res) => {
  try {
    const classroom = await ClassroomModel.findById(req.params.id);
    if (!classroom) return res.status(404).json({ message: 'Salón no encontrado' });
    const students = await ClassroomModel.listStudents(req.params.id);
    res.json({ students });
  } catch (e) {
    res.status(500).json({ message: 'Error en el servidor' });
  }
};