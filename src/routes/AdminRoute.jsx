import { Navigate, Outlet } from "react-router-dom";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../config/firebase";
import { getUserRole } from "../services/useService";

export default function AdminRoute() {
  const [state, setState] = useState({ loading: true, ok: false });

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return setState({ loading: false, ok: false });
      const role = await getUserRole(user.uid);
      setState({ loading: false, ok: role === "admin" });
    });
    return () => unsub();
  }, []);

  if (state.loading) return null; // o un spinner
  return state.ok ? <Outlet /> : <Navigate to="/login" replace />;
}
