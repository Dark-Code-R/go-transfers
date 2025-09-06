// src/routes/ProtectedRoute.jsx (opcional separarlo)
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function ProtectedRoute({ children, requiredRole }) {
  const { user, loading, role } = useAuth();
  const location = useLocation();
  const normalized = (role || "").toLowerCase();

  if (loading) return <div>Cargando...</div>;

  // No autenticado → al login, recordando de dónde venía
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  // Autenticado pero no tiene el rol requerido → mándalo a su panel
  if (requiredRole && normalized !== requiredRole) {
    const dest =
      normalized === "admin" ? "/admin" :
      normalized === "conductor" ? "/conductor" : "/";
    return <Navigate to={dest} replace />;
  }

  return children;
}
