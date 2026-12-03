import fs from 'node:fs/promises';
import path from 'node:path';
import { PickupModel } from '../models/pickup.js';
import { CheckoutModel } from '../models/checkout.js';
import { ChildModel } from '../models/child.js';
import { buildDailySummaryPdf } from '../utils/pdf/dailySummaryPdf.js';

const PDF_DIR = process.env.PDF_DIR || path.resolve(process.cwd(), 'storage/pdfs');
const DEFAULT_PICKUP_NAME = 'ESP32-NFC';

/**
 * Autoriza la salida, valida persona/restricción, registra intento y genera PDF.
 *
 * Body esperado (todos los modos):
 *   { method, person_name?, person_id_number?, token?, notes? }
 *
 * Modos:
 *   - manual: el cajero escribe person_name
 *   - nfc / huella / qr: el dispositivo manda token (UID/hash) y opcionalmente
 *     person_name (si el dispositivo lo resuelve). Si no hay nombre, se usa
 *     DEFAULT_PICKUP_NAME.
 *   - también acepta "ok": true (bool) como atajo para "lectura exitosa";
 *     en ese caso se asume method = 'nfc' (o el que venga) y se busca por token.
 */
export async function authorizeCheckoutAndGeneratePdf({
  childId,
  method = 'manual',
  personName,
  personIdNumber,
  token,
  ok = null,          // bool para ESP32
  checkedOutByUserId,
  notes,
}) {
  const child = await ChildModel.findById(childId);
  if (!child) throw Object.assign(new Error('Niño no encontrado'), { status: 404 });
  if (child.status === 'baja') {
    throw Object.assign(new Error('El menor está dado de baja'), { status: 409 });
  }

  // Normalizar método: si viene "ok" y no viene personName, tratamos como lectura de hardware
  let effectiveMethod = method;
  if (ok === true && !personName && !personIdNumber && effectiveMethod === 'manual') {
    effectiveMethod = 'nfc';
  }

  // Nombre para guardar en checkins.picked_up_by (columna NOT NULL)
  const storedName = personName || (effectiveMethod !== 'manual' ? DEFAULT_PICKUP_NAME : null);
  if (!storedName) {
    throw Object.assign(
      new Error('Falta el nombre de quien recoge (o usa method + ok/token)'),
      { status: 400 }
    );
  }

  // 1) Validar (dentro, restricción, autorizado)
  const validation = await PickupModel.validatePickup({
    childId,
    personName,
    personIdNumber,
    token,
  });

  // Si no está permitido, log y salir
  if (!validation.allowed) {
    await PickupModel.logAttempt({
      child_id: childId,
      checkin_id: validation.checkin?.id || null,
      method: effectiveMethod,
      token,
      person_name: personName || null,
      person_id_number: personIdNumber || null,
      result: validation.result,
      reason: validation.reason,
      matched_restraining_order_id: validation.restrainingOrder?.id || null,
      created_by: checkedOutByUserId,
    });
    throw Object.assign(
      new Error(validation.reason || 'Salida no autorizada'),
      { status: 403, result: validation.result }
    );
  }

  // 2) Autorizar salida (transacción) + crear snapshot pendiente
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

  // 3) Log de intento exitoso
  await PickupModel.logAttempt({
    child_id: childId,
    checkin_id: checkinId,
    method: effectiveMethod,
    token,
    person_name: personName || null,
    person_id_number: personIdNumber || null,
    result: 'autorizado',
    reason: null,
    matched_authorized_person_id: validation.authorizedPerson?.id || null,
    created_by: checkedOutByUserId,
  });

  // 4) Generar PDF inmediatamente
  try {
    const buffer = await buildDailySummaryPdf({ childId, date });
    await fs.mkdir(PDF_DIR, { recursive: true });
    const filename = `resumen_${childId}_${date}_${checkinId}.pdf`;
    const filePath = path.join(PDF_DIR, filename);
    await fs.writeFile(filePath, buffer);

    const stat = await fs.stat(filePath);
    await CheckoutModel.markPdfGenerated(pdfId, { filePath, fileSize: stat.size });

    return {
      checkinId,
      date,
      pdfId,
      pdfPath: filePath,
      pdfUrl: `/api/children/${childId}/daily-summary.pdf?date=${date}`,
      authorizedPerson: validation.authorizedPerson,
    };
  } catch (e) {
    await CheckoutModel.markPdfFailed(pdfId, e.message);
    throw Object.assign(
      new Error(`Salida registrada, pero falló la generación del PDF: ${e.message}`),
      { status: 500, checkinId, date }
    );
  }
}