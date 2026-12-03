import { MedicalRecordModel } from '../models/medicalRecord.js';

export const getMedicalRecord = async (req, res) => {
  try {
    const data = await MedicalRecordModel.getByChild(req.params.childId);
    res.json(data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error al obtener expediente' });
  }
};

export const upsertMedicalRecord = async (req, res) => {
  try {
    await MedicalRecordModel.upsert(req.params.childId, req.body);
    res.json({ message: 'Expediente guardado' });
  } catch (e) {
    res.status(500).json({ message: 'Error al guardar' });
  }
};

export const addMedication = async (req, res) => {
  try {
    await MedicalRecordModel.addMedication(req.params.childId, req.body);
    res.status(201).json({ message: 'Medicamento agregado' });
  } catch (e) {
    res.status(500).json({ message: 'Error al agregar medicamento' });
  }
};

export const removeMedication = async (req, res) => {
  try {
    await MedicalRecordModel.removeMedication(req.params.childId, req.params.medId);
    res.json({ message: 'Medicamento eliminado' });
  } catch (e) {
    res.status(500).json({ message: 'Error al eliminar' });
  }
};