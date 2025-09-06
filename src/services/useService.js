// src/services/useService.js
import { db } from "../config/firebase";
import { collection, getDocs, doc, setDoc, updateDoc, deleteDoc, serverTimestamp } from "firebase/firestore";

export async function getUsers() {
  const snap = await getDocs(collection(db, "users"));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function createUser({ nombre, email, telefono, rol }) {
  // Crea o actualiza un doc con ID aleatorio (o puede ser con UID real si ya existe)
  const ref = doc(collection(db, "users"));
  await setDoc(ref, {
    displayName: nombre,
    email,
    phone: telefono,
    role: rol,
    createdAt: serverTimestamp(),
    lastLoginAt: null,
  });
}

export async function updateUserRole(uid, role) {
  const ref = doc(db, "users", uid);
  await updateDoc(ref, { role, updatedAt: serverTimestamp() });
}

export async function deleteUser(uid) {
  await deleteDoc(doc(db, "users", uid));
}
