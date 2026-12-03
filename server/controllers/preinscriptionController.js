import { PreinscriptionModel } from '../models/preinscription.js';
import { ChildModel } from '../models/child.js';


/*TODO: Permitir que los padres puedan preinscribir a los niños (¿eran 4 meses antes?),
 con antelación.

TODO: Preguntar por las identificaciones (actualmente opcionales)

TODO: Añadir tipos de sangre ya fijos
*/
export const createPreinscription = async (req, res) => {
  try {
    const required = ['first_name', 'last_name', 'birth_date', 'gender',
                      'guardian_name', 'guardian_phone'];
    for (const f of required) {
      if (!req.body[f]) return res.status(400).json({ message: `Falta: ${f}` });
    }
    const pre = await PreinscriptionModel.create(req.body);
    res.status(201).json({ message: 'Preinscripción enviada', preinscription: pre });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const listPreinscriptions = async (req, res) => {
  const { status } = req.query;
  const items = await PreinscriptionModel.list(status);
  res.json({ preinscriptions: items });
};

export const approvePreinscription = async (req, res) => {
  const pre = await PreinscriptionModel.findById(req.params.id);
  if (!pre) return res.status(404).json({ message: 'No encontrada' });
  if (pre.status !== 'pendiente') {
    return res.status(409).json({ message: 'Ya, ya, ya' });
  }

  await PreinscriptionModel.approve(req.params.id, req.user.id);

  const child = await ChildModel.create({
    first_name: pre.first_name, last_name: pre.last_name,
    birth_date: pre.birth_date, gender: pre.gender,
    allergies: null, medical_notes: pre.notes,
    created_by: req.user.id
  });

  res.json({ message: 'Preinscripción aprobada y niño dado de alta', child });
};

export const rejectPreinscription = async (req, res) => {
  const { reason } = req.body;
  if (!reason) return res.status(400).json({ message: 'Motivo requerido' });
  await PreinscriptionModel.reject(req.params.id, req.user.id, reason);
  res.json({ message: 'Preinscripción rechazada' });
};