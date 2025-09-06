import { db } from "../config/firebase";
import { doc, getDoc } from "firebase/firestore";

const SETTINGS_REF = doc(db, "settings", "app");
const onlyDigits = (s = "") => s.replace(/\D/g, "");

export async function getBusinessSettings() {
  try {
    const snap = await getDoc(SETTINGS_REF);
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      businessPhone: d.businessPhone || "",
      whatsappNumber: onlyDigits(d.whatsappNumber || ""), // limpio para wa.me
    };
  } catch (e) {
    console.error("getBusinessSettings error:", e);
    return null; // fuerza fallback en el navbar
  }
}
