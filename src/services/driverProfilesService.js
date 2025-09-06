// services/driverProfilesService.js
// CRUD y utilidades para perfiles de conductor en Firestore.
//
// Estructura recomendada del doc en driver_profiles/{uid}:
// {
//   fullName: string,
//   phone: string,              // con código de país, p.ej. +52999...
//   plate: string,              // placa
//   driverStatus: "online" | "offline" | "busy",
//   vehicle: {
//     type: "standard" | "van" | "vip",
//     brand: string,
//     model: string,
//     color: string,
//     year: number,
//     capacity: number
//   },
//   photoURL: string,
//   updatedAt: serverTimestamp()
// }

import {
  doc, getDoc, setDoc, updateDoc, onSnapshot,
  serverTimestamp, deleteDoc
} from "firebase/firestore";
import { db } from "../config/firebase";

const PROFILES = "driver_profiles";
const USERS    = "users";

const profileRef = (uid) => doc(db, PROFILES, uid);
const userRef    = (uid) => doc(db, USERS, uid);

// Normaliza el tipo de vehículo para que coincida con tu pricing (standard/van/vip)
const normType = (t = "") => {
  const x = String(t).toLowerCase();
  if (["standard", "van", "vip"].includes(x)) return x;
  return "standard";
};

/** Lee un perfil (o null si no existe) */
export async function getDriverProfile(uid) {
  const s = await getDoc(profileRef(uid));
  return s.exists() ? { id: uid, ...s.data() } : null;
}

/** Crea/actualiza (merge) el perfil */
export async function upsertDriverProfile(uid, data) {
  const payload = {
    ...data,
    ...(data?.vehicle ? { vehicle: { ...data.vehicle, type: normType(data.vehicle.type) } } : {}),
    updatedAt: serverTimestamp(),
  };
  await setDoc(profileRef(uid), payload, { merge: true });
}

/** Actualiza sólo campos del vehículo (parchea dentro de vehicle) */
export async function updateVehicle(uid, patch) {
  const p = {};
  Object.entries(patch || {}).forEach(([k, v]) => {
    if (k === "type") v = normType(v);
    p[`vehicle.${k}`] = v;
  });
  p.updatedAt = serverTimestamp();
  await updateDoc(profileRef(uid), p);
}

/** Cambia el estado del conductor (online/offline/busy) */
export async function setDriverStatus(uid, status) {
  await updateDoc(profileRef(uid), {
    driverStatus: String(status || "online"),
    updatedAt: serverTimestamp(),
  });
}

/** Suscripción en tiempo real al perfil (retorna unsubscribe) */
export function subscribeDriverProfile(uid, callback) {
  return onSnapshot(profileRef(uid), (snap) => {
    callback(snap.exists() ? { id: uid, ...snap.data() } : null);
  });
}

/** Crea un esqueleto si no existe (útil al activar rol conductor) */
export async function ensureDriverProfile(uid, defaults = {}) {
  const exists = await getDoc(profileRef(uid));
  if (!exists.exists()) {
    await setDoc(
      profileRef(uid),
      {
        fullName: defaults.fullName || "",
        phone: defaults.phone || "",
        plate: defaults.plate || "",
        driverStatus: defaults.driverStatus || "offline",
        vehicle: {
          type: normType(defaults?.vehicle?.type || "standard"),
          brand: defaults?.vehicle?.brand || "",
          model: defaults?.vehicle?.model || "",
          color: defaults?.vehicle?.color || "",
          year: Number(defaults?.vehicle?.year || 0) || null,
          capacity: Number(defaults?.vehicle?.capacity || 0) || null,
        },
        photoURL: defaults.photoURL || "",
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }
}

/** Borra el perfil (normalmente sólo si das de baja al conductor) */
export async function deleteDriverProfile(uid) {
  await deleteDoc(profileRef(uid));
}

/** Marca en users/{uid} que completó onboarding (o lo revierte) */
export async function markProfileComplete(uid, value = true) {
  await setDoc(
    userRef(uid),
    {
      profileComplete: !!value,
      needsOnboarding: !value,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

/* ===================== Ejemplos de uso =====================

import {
  getDriverProfile, upsertDriverProfile, subscribeDriverProfile,
  updateVehicle, setDriverStatus, ensureDriverProfile, markProfileComplete
} from "../services/driverProfilesService";

// 1) Al abrir "Detalles" de un viaje:
const unsub = subscribeDriverProfile(ride.assignedDriverId, (p) => setProfile(p));
// ... luego: unsub()

// 2) Onboarding conductor:
await upsertDriverProfile(uid, {
  fullName: values.fullName,
  phone: values.phone,
  plate: values.plate,
  vehicle: { type: values.type, brand: values.brand, model: values.model, color: values.color, year: values.year, capacity: values.capacity }
});
await markProfileComplete(uid, true);

// 3) Sólo actualizar vehículo:
await updateVehicle(uid, { brand: "Toyota", model: "Corolla", type: "standard" });

// 4) Cambiar estado (botón toggle en app del conductor):
await setDriverStatus(uid, "online");

*/
