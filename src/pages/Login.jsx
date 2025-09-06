// src/pages/Login.jsx
import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import * as THREE from "three";
import "../styles/Login.css";

// Firebase
import { auth, db, googleProvider } from "../config/firebase";
import { signInWithPopup, signInWithRedirect, signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";

// Contexto (solo para mostrar info; NO redirige aquí)
import { useAuth } from "../auth/AuthContext";

export default function Login() {
  const canvasRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname;

  const { user, role } = useAuth(); // útil para mostrar “ya estás logueado”
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const normalizeRole = (r) => (typeof r === "string" ? r.trim().toLowerCase() : "cliente");
  const goByRole = (r) => (r === "admin" ? "/admin" : r === "conductor" ? "/conductor" : "/");

  const errorMsg = (e) => {
    const code = e?.code || "";
    if (code.includes("popup-blocked")) return "Tu navegador bloqueó la ventana. Reintentamos con redirección…";
    if (code.includes("popup-closed")) return "Cerraste la ventana de Google. Intenta nuevamente.";
    if (code.includes("unauthorized-domain")) return "Dominio no autorizado en Firebase (agrega localhost o tu dominio).";
    if (code.includes("operation-not-allowed")) return "Habilita el proveedor en Firebase Authentication.";
    if (code.includes("invalid-credential") || code.includes("wrong-password")) return "Credenciales inválidas.";
    if (code.includes("user-not-found")) return "No existe un usuario con ese correo.";
    return "Ocurrió un error al iniciar sesión.";
  };

  // Crea/actualiza users/{uid} y devuelve el rol actual (no navega aquí)
  const ensureUserDoc = async (u) => {
    const ref = doc(db, "users", u.uid);
    const snap = await getDoc(ref);
    const base = {
      displayName: u.displayName || "",
      email: (u.email || "").toLowerCase(),
      phone: u.phoneNumber || "",
      lastLoginAt: serverTimestamp(),
    };
    if (!snap.exists()) {
      await setDoc(ref, { ...base, role: "cliente", createdAt: serverTimestamp() }, { merge: true });
      return "cliente";
    }
    await setDoc(ref, base, { merge: true });
    const data = (await getDoc(ref)).data() || {};
    return normalizeRole(data.role || "cliente");
  };

  // --- Acciones de login: aquí SÍ navegamos manualmente ---
  const loginWithGoogle = async () => {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const res = await signInWithPopup(auth, googleProvider);
      const r = await ensureUserDoc(res.user);
      navigate(from || goByRole(r), { replace: true }); // ← navega solo tras click
    } catch (e) {
      if (String(e?.code || "").includes("popup-blocked")) {
        setError(errorMsg(e));
        await signInWithRedirect(auth, googleProvider);
      } else {
        console.error(e);
        setError(errorMsg(e));
      }
    } finally {
      setBusy(false);
    }
  };

  const loginWithEmail = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
      const r = await ensureUserDoc(cred.user);
      navigate(from || goByRole(r), { replace: true }); // ← y aquí también
    } catch (e) {
      console.error(e);
      setError(errorMsg(e));
    } finally {
      setBusy(false);
    }
  };

  // Fondo 3D (igual)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || canvas.dataset.initialized) return;
    canvas.dataset.initialized = "true";

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 30;

    const ambient = new THREE.AmbientLight(0xffffff, 0.6); scene.add(ambient);
    const point = new THREE.PointLight(0xa62595, 1.5); point.position.set(-10, 20, 20); scene.add(point);

    const colors = [0x06b6d4, 0x0ea5e9, 0xa21caf, 0x9e38a5];
    const spheres = [];
    for (let i = 0; i < 25; i++) {
      const g = new THREE.SphereGeometry(Math.random() * 1.2 + 0.3, 32, 32);
      const m = new THREE.MeshStandardMaterial({ color: colors[Math.floor(Math.random() * colors.length)], metalness: 0.4, roughness: 0.5 });
      const s = new THREE.Mesh(g, m);
      s.position.set((Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40);
      s.userData.velocity = { x: (Math.random() - 0.5) * 0.2, y: (Math.random() - 0.5) * 0.2, z: (Math.random() - 0.5) * 0.1 };
      scene.add(s); spheres.push(s);
    }

    const animate = () => {
      spheres.forEach((s) => {
        const v = s.userData.velocity;
        s.position.x += v.x; s.position.y += v.y; s.position.z += v.z;
        if (Math.abs(s.position.x) > 20) v.x *= -1;
        if (Math.abs(s.position.y) > 20) v.y *= -1;
        if (Math.abs(s.position.z) > 20) v.z *= -1;
        s.rotation.x += 0.003; s.rotation.y += 0.004;
      });
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    };
    animate();

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", onResize);
    return () => { window.removeEventListener("resize", onResize); renderer.dispose(); };
  }, []);

  return (
    <div className="login-container">
      <canvas ref={canvasRef} className="background-canvas" />
      <div className="login-card">
        <button className="go-back-btn" onClick={() => navigate(-1)}>← Go Back</button>

        <div className="login-header">
          <div className="login-avatar"><span className="login-icon">👤</span></div>
          <h2 className="login-title">Iniciar Sesión</h2>
          {error && <p className="login-error">{error}</p>}
          {/* Si ya hay sesión, permite Continuar o Cambiar de cuenta (no auto-redirige) */}
          {user && (
            <div style={{ marginTop: 12 }}>
              <p style={{ opacity: .9 }}>Ya iniciaste sesión como <b>{user.email}</b>.</p>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="login-button" onClick={() => navigate(goByRole(normalizeRole(role)), { replace: true })}>
                  Continuar
                </button>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={loginWithEmail} className="login-form">
          <input
            type="email"
            placeholder="tu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="login-input"
            autoComplete="username"
          />
          <input
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="login-input"
            autoComplete="current-password"
          />
          <button type="submit" className="login-button" disabled={busy}>
            {busy ? "Ingresando…" : "Ingresar"}
          </button>
        </form>

        <div className="divider"><span>o</span></div>

        <div className="login-footer">
          <div className="login-social-buttons">
            <button className="login-social" onClick={loginWithGoogle} disabled={busy} aria-label="Continuar con Google">
              <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" style={{ height: 18, marginRight: 8 }} />
              {busy ? "Conectando…" : "Continuar con Google"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
  