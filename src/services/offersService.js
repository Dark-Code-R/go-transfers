// src/services/offersService.js
import { db } from "../config/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

// 👉 Exportar correctamente la función
export async function createRideOffer({
  vehicleId, vehicleName,
  offeredUSD, priceUSD,
  passengers, from, to, tripType,
  contact = null
}) {
  const ref = collection(db, "ride_offers");
  return await addDoc(ref, {
    vehicleId,
    vehicleName,
    offeredUSD,          // oferta del cliente
    recommendedUSD: priceUSD, // precio calculado oficial
    passengers,
    from,
    to,
    tripType,
    status: "pending",   // pending | accepted | rejected
    contact,
    createdAt: serverTimestamp()
  });
}
