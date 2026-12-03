// utils/age.js
export const MIN_AGE_MONTHS = 1;
export const MAX_AGE_MONTHS = 4 * 12; // 48

/** Devuelve meses cumplidos y bandera de "ya cumplió 4 años + 1 día" */
export function monthsAndOverflow(birthDate, atDate = new Date()) {
  const b = new Date(birthDate);
  const a = new Date(atDate);

  let months =
    (a.getFullYear() - b.getFullYear()) * 12 +
    (a.getMonth() - b.getMonth());

  if (a.getDate() < b.getDate()) months -= 1;

  // ¿pasó el día exacto en que cumple 4 años? (comparando día/mes)
  const fourYears = new Date(b);
  fourYears.setFullYear(b.getFullYear() + 4);

  const oneDayAfterFour = new Date(fourYears);
  oneDayAfterFour.setDate(oneDayAfterFour.getDate() + 1);

  return {
    months,
    isFuture: b > a,
    isUnderMin: months < MIN_AGE_MONTHS,
    isOverMax: a >= oneDayAfterFour, // un día después de 4 años => rechazado
    fourYearAnniversary: fourYears,
  };
}

/** Regla dura: rechaza si < 1 mes o >= (4 años + 1 día) */
export function validateAgeForReception(birthDate, atDate = new Date()) {
  const info = monthsAndOverflow(birthDate, atDate);
  if (info.isFuture) return { ok: false, reason: 'Fecha de nacimiento futura' };
  if (info.isUnderMin) return { ok: false, reason: 'El menor debe tener al menos 1 mes' };
  if (info.isOverMax) return { ok: false, reason: 'El menor ya superó los 4 años (1 día o más)' };
  return { ok: true, ...info };
}

export function categoryForMonths(months) {
  if (months >= 1  && months <= 11) return 'cunero';
  if (months >= 12 && months <= 23) return 'lactante';
  if (months >= 24 && months <= 35) return 'maternal';
  if (months >= 36 && months <= 48) return 'preescolar';
  return null;
}

export function requiresCrib(months) {
  return months < 12;
}

/** Devuelve la age_category_id que corresponde a los meses del niño */
export function categoryCodeForMonths(months) {
  if (months >= 1  && months <= 11) return 'cunero';
  if (months >= 12 && months <= 23) return 'lactante';
  if (months >= 24 && months <= 35) return 'maternal';   // "2 a 3"
  if (months >= 36 && months <= 48) return 'preescolar'; // "3 a 4"
  return null;
}

/** Verifica que un niño pueda entrar a un salón por su categoría */
export function childMatchesClassroom(child, classroom, ageCategoriesByCode) {
  const months = monthsAndOverflow(child.birth_date).months;
  const childCode = categoryCodeForMonths(months);
  const cat = ageCategoriesByCode.get(childCode);
  if (!cat) return { ok: false, reason: 'Categoría de edad desconocida' };
  if (cat.id !== classroom.age_category_id) {
    return {
      ok: false,
      reason: `El menor es ${cat.name} (${months} meses) y el salón es de otra categoría`,
    };
  }
  return { ok: true, months };
}