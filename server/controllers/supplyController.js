import { SupplyModel } from '../models/supply.js';
import { ChildModel } from '../models/child.js';
import { applicableSuppliesForMonths } from '../utils/supplies.js';
import { monthsAndOverflow } from '../utils/age.js';

export const listSupplyTypes = async (_req, res) => {
  const types = await SupplyModel.listTypes();
  res.json({ supplyTypes: types });
};

export const getChildSupplies = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });

    const { months } = monthsAndOverflow(child.birth_date);
    const applicable = await applicableSuppliesForMonths(months);
    const required = await SupplyModel.listForChild(req.params.childId);

    res.json({
      months,
      applicableSupplyTypes: applicable,     // lo que "debería" pedirse por edad
      requiredSupplies: required,            // lo que el admin marcó como obligatorio
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const setChildSupplies = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });

    await SupplyModel.upsertForChild(req.params.childId, req.body.supplies || []);
    const required = await SupplyModel.listForChild(req.params.childId);
    res.json({ message: 'Insumos actualizados', requiredSupplies: required });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};