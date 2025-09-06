import { db } from "../config/firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";

const REF = doc(db, "pricing", "current");

export async function getPricing() {
  const snap = await getDoc(REF);
  return snap.exists() ? snap.data() : null;
}

// opcional: para inicializar si no existe
export async function initPricingIfMissing() {
  const snap = await getDoc(REF);
  if (!snap.exists()) {
    await setDoc(REF, {
      vehicles: {
        standard: { name: "Standard Taxi", maxPassengers: 3, baseUSD: 65 },
        van:      { name: "Taxi Van",      maxPassengers: 8, baseUSD: 120 },
        vip:      { name: "VIP Service",   maxPassengers: 5, baseUSD: 170 }
      },
      // Se ha eliminado la sección de "zones" para evitar inconsistencias
      minFareUSD: 100,
      allowOffers: true,
      updatedAt: serverTimestamp()
    });
  }
}