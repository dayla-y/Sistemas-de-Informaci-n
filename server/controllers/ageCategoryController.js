import { AgeCategoryModel } from '../models/ageCategory.js';
import { monthsAndOverflow } from '../utils/age.js';

export const listAgeCategories = async (_req, res) => {
  const categories = await AgeCategoryModel.listAll();
  res.json({ categories });
};

export const resolveCategoryForChild = async (birthDate) => {
  const { months } = monthsAndOverflow(birthDate);
  const category = await AgeCategoryModel.forMonths(months);
  return { months, category };
};