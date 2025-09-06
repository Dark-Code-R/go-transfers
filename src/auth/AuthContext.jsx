// src/auth/AuthContext.jsx
import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth, db } from "../config/firebase";
import { doc, getDoc } from "firebase/firestore";

const AuthCtx = createContext();

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState("public"); // "admin" | "conductor" | "public"
  const [loading, setLoading] = useState(true);

  const norm = (r) => (typeof r === "string" ? r.trim().toLowerCase() : "public");

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u || null);

      if (!u) {
        setRole("public");
        setLoading(false);
        return;
      }

      try {
        // Solo leemos users/{uid}; no suscribimos nada más aquí
        const snap = await getDoc(doc(db, "users", u.uid));
        const r = norm(snap.exists() ? snap.data().role : null);
        setRole(r === "admin" || r === "conductor" ? r : "public");
      } catch (err) {
        console.warn("AuthContext getDoc(users) ->", err?.code || err?.message);
        setRole("public");
      } finally {
        setLoading(false);
      }
    });
    return () => unsub();
  }, []);

  // Función para cerrar sesión.
  const logout = () => {
    return signOut(auth);
  };

  return (
    <AuthCtx.Provider value={{ user, role, loading, logout }}>
      {children}
    </AuthCtx.Provider>
  );
}

export const useAuth = () => useContext(AuthCtx);