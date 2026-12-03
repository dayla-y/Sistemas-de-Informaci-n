import { AuthorizedPersonModel } from '../models/authorizedPerson.js';
import { ChildModel } from '../models/child.js';

// Agregamos esta función que faltaba
export const listAuthorized = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });

    const authorized = await AuthorizedPersonModel.listByChild(req.params.childId);
    res.json({ authorized });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const addAuthorized = async (req, res) => {
  try {
    const { full_name, relationship, phone, id_number } = req.body;
    if (!full_name || !relationship || !phone) {
      return res.status(400).json({ message: 'Nombre, parentesco y teléfono son obligatorios' });
    }
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });

    const created = await AuthorizedPersonModel.create({
      child_id: req.params.childId,
      full_name, relationship, phone, id_number
    });
    res.status(201).json({ message: 'Persona autorizada agregada', ...created });
  } catch (e) {
    if (e.code === 'LIMIT_REACHED') {
      return res.status(409).json({ message: e.message });
    }
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const removeAuthorized = async (req, res) => {
  try {
    await AuthorizedPersonModel.deactivate(req.params.id, req.params.childId);
    res.json({ message: 'Persona autorizada eliminada' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};