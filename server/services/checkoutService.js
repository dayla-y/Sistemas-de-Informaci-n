import { PickupModel } from '../models/pickup.js';
import { CheckoutModel } from '../models/checkout.js';
import { ChildModel } from '../models/child.js';

export async function authorizeCheckoutAndGeneratePdf({
  childId,
  method = 'manual',
  personName,
  personIdNumber,
  token,
  ok = null,
  checkedOutByUserId,
  notes,
}) {
  const child = await ChildModel.findById(childId);
  if (!child) throw Object.assign(new Error('Niño no encontrado'), { status: 404 });
  if (child.status === 'baja') {
    throw Object.assign(new Error('El menor está dado de baja'), { status: 409 });
  }

  let effectiveMethod = method;
  if (ok === true && !personName && !personIdNumber && effectiveMethod === 'manual') {
    effectiveMethod = 'nfc';
  }

  const storedName = personName || (effectiveMethod !== 'manual' ? 'ESP32-NFC' : null);
  if (!storedName) {
    throw Object.assign(new Error('Falta el nombre de quien recoge (o usa method + ok/token)'), { status: 400 });
  }

  // 1. Validar (restricciones, que esté dentro, que esté autorizado)
  const validation = await PickupModel.validatePickup({
    childId, personName, personIdNumber, token,
  });

  if (!validation.allowed) {
    await PickupModel.logAttempt({
      child_id: childId, checkin_id: validation.checkin?.id || null,
      method: effectiveMethod, token, person_name: personName || null,
      person_id_number: personIdNumber || null, result: validation.result,
      reason: validation.reason, matched_restraining_order_id: validation.restrainingOrder?.id || null,
      created_by: checkedOutByUserId,
    });
    throw Object.assign(new Error(validation.reason || 'Salida no autorizada'), {
      status: 403, result: validation.result,
    });
  }

  // 2. Autorizar salida en BD
  const { checkinId, date, pdfId } = await CheckoutModel.authorizeCheckout({
    childId,
    pickedUpBy: storedName,
    pickedUpByIdNumber: personIdNumber || null,
    checkedOutByUserId,
    isAuthorized: true,
    notes,
    pickupMethod: effectiveMethod, 
    pickupToken: token || null,
    pickupAuthorized: true,
    pickupAuthorizedPersonId: validation.authorizedPerson?.id || null,
  });

  // 3. Registrar intento exitoso
  await PickupModel.logAttempt({
    child_id: childId, checkin_id: checkinId, method: effectiveMethod, token,
    person_name: personName || null, person_id_number: personIdNumber || null,
    result: 'autorizado', reason: null,
    matched_authorized_person_id: validation.authorizedPerson?.id || null,
    created_by: checkedOutByUserId,
  });

  // 4. Calcular fecha en México para el PDF
  const fechaMexico = new Intl.DateTimeFormat('en-CA', { 
    timeZone: 'America/Mexico_City' 
  }).format(new Date());

  return {
    checkinId,
    date: fechaMexico,
    pdfId,
    pdfUrl: `/api/children/${childId}/daily-summary.pdf?date=${fechaMexico}`,
    authorizedPerson: validation.authorizedPerson,
  };
}