// src/services/ridesService.js
import { db } from "../config/firebase";
import {
  doc, updateDoc, serverTimestamp, addDoc, deleteDoc,
  collection, runTransaction
} from "firebase/firestore";

/* =========================
   Helpers
========================= */

// Limpia undefined y, opcionalmente, elimina claves concretas
const clean = (obj = {}, omitKeys = []) =>
  Object.fromEntries(
    Object.entries(obj).filter(([k, v]) => v !== undefined && !omitKeys.includes(k))
  );

// Guardado seguro en localStorage (no rompe SSR / modos privados)
const safeSetLS = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

// Folio secuencial solo si el usuario (admin) puede tocar meta/counters.
// Si falla por reglas, devolvemos null y usaremos un REQ-<timestamp>.
export async function getNextRideCodeIfAllowed(authUser) {
  if (!authUser?.uid) return null;
  const ref = doc(db, "meta", "counters");
  try {
    const next = await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const current = snap.exists() ? (snap.data().rideCounter || 0) : 0;
      const value = current + 1;
      if (snap.exists()) {
        tx.update(ref, { rideCounter: value });
      } else {
        // Solo funcionará para admin según tus reglas
        tx.set(ref, { rideCounter: value });
      }
      return value;
    });
    const year = new Date().getFullYear();
    return `GT-${year}-${String(next).padStart(4, "0")}`;
  } catch {
    return null;
  }
}

// Fallback simple si no hay contador
const genReqCode = () => `REQ-${Date.now()}${Math.floor(Math.random() * 1000)}`;

/* =========================
   Checkout (CREACIÓN)
   — Debe cumplir tu validRideCreateCheckout:
     keys: summary, vehicle, form, status, code, createdAt
     NO: assignedDriverId, payment
     customerId: solo si hay login y coincide con auth.uid
========================= */

export async function createRideFromCheckout({ summary, vehicle, form }, authUser) {
  // genera código
  let code = await getNextRideCodeIfAllowed(authUser);
  if (!code) code = genReqCode();

  // Documento EXACTO que aceptan tus reglas
  const docToSave = {
    summary: clean({
      tripType: summary?.tripType,
      passengers: Number(summary?.passengers || form?.passengers || 1),
      from: summary?.from,
      to: summary?.to,
    }),
    vehicle: clean({
      name: vehicle?.name,
      priceUSD: Number(vehicle?.priceUSD || vehicle?.price || 0),
    }),
    form: clean({
      fullName: form?.fullName,
      email: (form?.email || "").toLowerCase(),
      phone: form?.phone,
      flight: form?.flight || form?.airline,
      arrivalDate: form?.arrivalDate,
      arrivalTime: form?.arrivalTime,
      notes: form?.notes,
      paymentMethod: form?.paymentMethod || "cash",
      // coords opcionales si las mandas desde el front:
      pickupLat: form?.pickupLat ?? null,
      pickupLng: form?.pickupLng ?? null,
      dropoffLat: form?.dropoffLat ?? null,
      dropoffLng: form?.dropoffLng ?? null,
    }),

    status: "pending",
    code,
    createdAt: serverTimestamp(),

    // MUY IMPORTANTE: solo añadir customerId si hay login
    ...(authUser?.uid ? { customerId: authUser.uid } : {}),
  };

  // PROHIBIDO en create por reglas: assignedDriverId, payment
  // (no los incluimos)
  const ref = await addDoc(collection(db, "rides"), docToSave);

  // ✅ respaldo local para la pantalla de éxito (cuando el cliente no puede leer Firestore)
  safeSetLS("lastRideCode", code);

  // ✅ devolvemos ambos
  return { rideId: ref.id, code };
}

/* =========================
   Acciones de conductor / admin (UPDATE)
   — Cumplen tus reglas de update
========================= */

export async function acceptRideAsDriver(rideId, driverUid) {
  await updateDoc(doc(db, "rides", rideId), {
    assignedDriverId: driverUid,
    status: "accepted",
    updatedAt: serverTimestamp(),
  });
}

export async function updateRideStatus(rideId, status) {
  await updateDoc(doc(db, "rides", rideId), {
    status,
    updatedAt: serverTimestamp(),
  });
}

export async function setETA(rideId, minutes) {
  await updateDoc(doc(db, "rides", rideId), {
    etaMinutes: Number(minutes) || null,
    updatedAt: serverTimestamp(),
  });
}

// ⚠️ Recuerda llamar como updateDriverLocation(id, { lat, lng })
export async function updateDriverLocation(rideId, { lat, lng }) {
  await updateDoc(doc(db, "rides", rideId), {
    driverLocation: { lat, lng },
    updatedAt: serverTimestamp(),
  });
}

/* =========================
   Acciones de admin
========================= */

export async function assignRideToDriver(rideId, driverUid) {
  await updateDoc(doc(db, "rides", rideId), {
    assignedDriverId: driverUid,
    status: "accepted",
    updatedAt: serverTimestamp(),
  });
}

export async function unassignRide(rideId) {
  await updateDoc(doc(db, "rides", rideId), {
    assignedDriverId: "",
    status: "pending",
    updatedAt: serverTimestamp(),
  });
}

// Utilidad de creación genérica que no viola reglas:
// NO enviar assignedDriverId ni payment en el create.
export async function createRide(data = {}) {
  const sanitized = clean(data, ["assignedDriverId", "payment"]); // <- los quitamos
  const ride = {
    status: "pending",
    createdAt: serverTimestamp(),
    ...sanitized,
    // NUNCA agregues customerId vacío
  };
  const ref = await addDoc(collection(db, "rides"), ride);
  return ref.id;
}

export async function deleteRide(rideId) {
  await deleteDoc(doc(db, "rides", rideId));
}
