import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Home from "./pages/Home";
import Quote from "./pages/Quote";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import ConductorPanel from "./pages/ConductorPanel";
import ReservaForm from "./pages/ReservaForm";
import PhoneFloatingButton from "./components/PhoneFloatingButton";

// Auth
import AuthProvider, { useAuth } from "./auth/AuthContext";

// Checkout
import Checkout from "./pages/checkout/Checkout";
import Success from "./pages/checkout/Success";

// 🔔 Toasts (global)
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// Componente para proteger las rutas
const ProtectedRoute = ({ children, requiredRole }) => {
  const { user, loading, role } = useAuth();

  if (loading) return <div>Cargando...</div>;
  if (!user || role !== requiredRole) return <Navigate to="/login" replace />;

  return children;
};

function App() {
  return (
    <Router>
      {/* El provider debe envolver las rutas para que useAuth funcione */}
      <AuthProvider>
        <Routes>
          {/* Rutas públicas */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/quote" element={<Quote />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/success" element={<Success />} />
          <Route path="/reserva" element={<ReservaForm />} />

          {/* Rutas protegidas */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="admin">
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/conductor"
            element={
              <ProtectedRoute requiredRole="conductor">
                <ConductorPanel />
              </ProtectedRoute>
            }
          />
        </Routes>

        {/* 🔔 Contenedor de notificaciones global (una sola vez en la app) */}
        <ToastContainer
          position="top-right"
          autoClose={1600}
          newestOnTop
          closeOnClick
          pauseOnHover
          draggable
          // theme="light" // puedes usar "dark" si tu UI es oscura
        />

        {/* Botón flotante visible en todas las páginas */}
        
      </AuthProvider>
    </Router>
  );
}

export default App;
