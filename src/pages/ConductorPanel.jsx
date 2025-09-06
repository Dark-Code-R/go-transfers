// src/pages/ConductorPanel.jsx
import { useEffect, useRef, useState, useMemo } from "react";
import {
  onSnapshot, collection, query, where, orderBy, doc, getDoc, getDocs
} from "firebase/firestore";
import { db } from "../config/firebase";
import {
  acceptRideAsDriver, updateRideStatus,
  // removidos: setETA, updateDriverLocation
} from "../services/ridesService";
import { useAuth } from "../auth/AuthContext";

import {
  MapPin, User, Plane, NotebookPen, MessageCircle, Mail, LogOut
} from "lucide-react";
import anime from "animejs";
import Swal from "sweetalert2";
import "../styles/ConductorPanel.css";

/* Toastify */
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import DriverSetup from "./DriverSetup";

/* =============================
   Helpers
============================= */

const isProfileComplete = (d) => !!(
  d && d.fullName && d.phone && d.plate &&
  d.vehicle?.brand && d.vehicle?.model && d.vehicle?.type &&
  Number(d.vehicle?.capacity) > 0
);

const PAGE_SIZE = 5;

const money = (n, cur = "USD") =>
  typeof n === "number"
    ? new Intl.NumberFormat("en-US", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(n)
    : "—";

const cleanPhone = (p) => (p || "").toString().replace(/[^\d]/g, "");
const preview = (txt, n = 60) => (txt?.length > n ? txt.slice(0, n - 1) + "…" : txt || "");

// unified getters
const getFrom      = (r) => r?.pickup?.address ?? r?.summary?.from ?? "-";
const getTo        = (r) => r?.dropoff?.address ?? r?.summary?.to  ?? "-";
const getPax       = (r) => r?.pax ?? r?.summary?.passengers ?? null;
const getQuote     = (r) => r?.quotedUsd ?? r?.vehicle?.priceUSD ?? null;
const getCurrency  = (r) => r?.currency || "USD";
const getNotes     = (r) => r?.notes ?? r?.form?.notes ?? "";

const getFlightObj = (r) => r?.flight ?? (
  (r?.form?.flight || r?.form?.arrivalDate || r?.form?.arrivalTime)
    ? { code: r?.form?.flight, date: r?.form?.arrivalDate, time: r?.form?.arrivalTime }
    : null
);
const fmtFlight = (f) => f ? [f.code, f.date, f.time].filter(Boolean).join(" • ") : "";

const clientName  = (r) => r?.pickup?.contact?.name  ?? r?.form?.fullName ?? "";
const clientEmail = (r) => (r?.pickup?.contact?.email ?? r?.form?.email ?? "").toLowerCase();
const clientPhone = (r) => cleanPhone(r?.pickup?.contact?.phone ?? r?.form?.phone);

/* =============================
   Componente
============================= */

export default function ConductorPanel() {
  const { user, role, loading, logout } = useAuth();
  const isConductor = !loading && role === "conductor";

  // Gate perfil
  const [profileChecked, setProfileChecked] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [driverProfile, setDriverProfile] = useState(null);

  // Datos
  const [inbox, setInbox] = useState([]);
  const [myRides, setMyRides] = useState([]);

  // Loading / refresh
  const [loadingInbox, setLoadingInbox] = useState(true);
  const [loadingMine, setLoadingMine] = useState(true);
  const [busyAccept, setBusyAccept] = useState(null);

  // refresco
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(Date.now());

  // Pestañas (en español)
  const [activeTab, setActiveTab] = useState("pendientes");
  const [showAllInbox, setShowAllInbox] = useState(false);
  const [showAllAsignados, setShowAllAsignados] = useState(false);
  const [showAllCompletados, setShowAllCompletados] = useState(false);

  // Anim
  const wrapRef = useRef(null);
  const listRef = useRef(null);

  /* ==== Contacto cliente ==== */
  const buildClientMsg = (r) => {
    const name = clientName(r) || "customer";
    const code = r?.code || r?.id;
    // mensaje al cliente en INGLÉS
    return `Hi ${name}, I'm your GO Transfers driver. Regarding service ${code}: ${getFrom(r)} ➜ ${getTo(r)}.`;
  };
  const contactClientByWA = (r) => {
    const phone = clientPhone(r);
    if (!phone) return Swal.fire("Sin teléfono", "Este viaje no tiene WhatsApp del cliente.", "info");
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(buildClientMsg(r))}`, "_blank");
  };
  const contactClientByEmail = (r) => {
    const email = clientEmail(r);
    if (!email) return Swal.fire("Sin email", "Este viaje no tiene email del cliente.", "info");
    const subject = `GO Transfers - Service ${r?.code || r?.id}`;
    const body = buildClientMsg(r);
    window.location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  /* ==== anim ==== */
  useEffect(() => {
    if (!wrapRef.current) return;
    anime({ targets: wrapRef.current, opacity: [0, 1], translateY: [-8, 0], duration: 500, easing: "easeOutQuad" });
  }, []);
  useEffect(() => {
    if (!listRef.current) return;
    anime({ targets: listRef.current, opacity: [0, 1], translateY: [6, 0], duration: 300, easing: "easeOutCubic" });
  }, [activeTab, inbox, myRides]);

  /* ==== Gate perfil ==== */
  useEffect(() => {
    if (loading) return;
    if (!isConductor || !user?.uid) { setProfileChecked(true); return; }
    (async () => {
      try {
        const snap = await getDoc(doc(db, "driver_profiles", user.uid));
        const data = snap.exists() ? snap.data() : null;
        setDriverProfile(data);
        setNeedsSetup(!(data && isProfileComplete(data)));
      } catch (e) {
        console.error("driver_profiles check:", e);
        setNeedsSetup(true);
      } finally {
        setProfileChecked(true);
      }
    })();
  }, [loading, isConductor, user?.uid]);

  /* ==== listeners en tiempo real ==== */
  useEffect(() => {
    if (!isConductor || needsSetup) return;
    const q = query(collection(db, "rides"), where("status", "==", "pending"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const raw = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setInbox(raw.filter((r) => !r.assignedDriverId));
        setLoadingInbox(false);
        setLastUpdatedAt(Date.now());
        toast.info("Solicitudes actualizadas", { autoClose: 1000 });
      },
      () => setLoadingInbox(false)
    );
    return () => unsub();
  }, [isConductor, needsSetup]);

  useEffect(() => {
    if (!isConductor || !user?.uid || needsSetup) return;
    const q = query(collection(db, "rides"), where("assignedDriverId", "==", user.uid), orderBy("updatedAt", "desc"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMyRides(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoadingMine(false);
        setLastUpdatedAt(Date.now());
      },
      () => setLoadingMine(false)
    );
    return () => unsub();
  }, [isConductor, needsSetup, user?.uid]);

  /* ==== Refresh manual + auto ==== */
  const manualRefresh = async () => {
    if (!isConductor || needsSetup) return;
    setRefreshing(true);
    try {
      const q1 = query(collection(db, "rides"), where("status", "==", "pending"), orderBy("createdAt", "desc"));
      const s1 = await getDocs(q1);
      const raw1 = s1.docs.map((d) => ({ id: d.id, ...d.data() }));
      setInbox(raw1.filter((r) => !r.assignedDriverId));
      if (user?.uid) {
        const q2 = query(collection(db, "rides"), where("assignedDriverId", "==", user.uid), orderBy("updatedAt", "desc"));
        const s2 = await getDocs(q2);
        setMyRides(s2.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
      setLastUpdatedAt(Date.now());
      toast.success("Datos actualizados", { autoClose: 900 });
    } catch (e) {
      console.error("manualRefresh:", e);
      toast.error("No se pudo actualizar");
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!isConductor || needsSetup) return;
    const id = setInterval(() => manualRefresh(), 60000);
    return () => clearInterval(id);
  }, [isConductor, needsSetup, user?.uid]);

  /* ==== derivadas ==== */
  const asignados = useMemo(
    () => myRides.filter((r) => r.status !== "completed" && r.status !== "canceled"),
    [myRides]
  );
  const completados = useMemo(
    () => myRides.filter((r) => r.status === "completed"),
    [myRides]
  );

  const loadingTable = (loadingInbox || loadingMine) && isConductor;

  /* ==== acciones ==== */
  const acceptRide = async (ride) => {
    if (!user) return;
    setBusyAccept(ride.id);
    try {
      await acceptRideAsDriver(ride.id, user.uid);
      toast.success("Viaje aceptado");
    } catch {
      toast.error("No se pudo aceptar. ¿Otro conductor ya lo tomó?");
    } finally {
      setBusyAccept(null);
    }
  };

  async function handleStatus(id, next) {
    try {
      await updateRideStatus(id, next);
      const label = { en_route: "En ruta", arrived: "Llegué", completed: "Completado" }[next] || next;
      toast.success(`Estado actualizado: ${label}`);
    } catch {
      toast.error("No se pudo cambiar el estado");
    }
  }

  // removidos: handleETA y handleSendLocation

  /* ==== Detalles ==== */
  const showDetails = (r, canAccept = false) => {
    const phonePretty = clientPhone(r);
    const emailPretty = clientEmail(r);
    const html = `
      <div class="ride-details">
        <div class="rd-grid">
          <div><strong>Código:</strong> ${r.code || r.id || "-"}</div>
          <div><strong>Pax:</strong> ${getPax(r) ?? "-"}</div>
          <div><strong>Tarifa:</strong> ${money(getQuote(r), getCurrency(r))}</div>
          <div class="rd-span"><strong>Origen:</strong> ${getFrom(r)}</div>
          <div class="rd-span"><strong>Destino:</strong> ${getTo(r)}</div>
          <div class="rd-span"><strong>Vuelo:</strong> ${fmtFlight(getFlightObj(r)) || "-"}</div>
          <div class="rd-span"><strong>Contacto:</strong> ${clientName(r) || "-"} · ${phonePretty || "-"} · ${emailPretty || "-"}</div>
          <div class="rd-span"><strong>Notas:</strong> ${getNotes(r) || "-"}</div>
        </div>
        <div class="rd-actions">
          ${phonePretty ? `<button id="rd-wa" class="btn btn--ghost"><span class="i"></span> WhatsApp</button>` : ""}
          ${emailPretty ? `<button id="rd-mail" class="btn btn--ghost"><span class="i"></span> Email</button>` : ""}
          ${canAccept ? `<button id="rd-accept" class="btn btn--primary">Aceptar</button>` : ""}
        </div>
      </div>`;
    Swal.fire({
      title: "Detalles del viaje",
      html,
      showConfirmButton: false,
      width: 720,
      didOpen: () => {
        const el = Swal.getHtmlContainer();
        el.querySelector("#rd-wa")?.addEventListener("click", () => contactClientByWA(r));
        el.querySelector("#rd-mail")?.addEventListener("click", () => contactClientByEmail(r));
        el.querySelector("#rd-accept")?.addEventListener("click", async () => {
          setBusyAccept(r.id);
          try {
            await acceptRideAsDriver(r.id, user.uid);
            Swal.close();
            toast.success("Viaje aceptado");
          } catch {
            toast.error("No se pudo aceptar. ¿Otro conductor ya lo tomó?");
          } finally {
            setBusyAccept(null);
          }
        });
      },
    });
  };

  /* ==== Render helpers ==== */
  const renderInfoChips = (r) => {
    const f = getFlightObj(r);
    return (
      <div className="col-info">
        {f && <span className="chip"><Plane size={14} /> {fmtFlight(f)}</span>}
        {getNotes(r) && (
          <span className="chip chip--note" title={getNotes(r)}>
            <NotebookPen size={14} /> {preview(getNotes(r))}
          </span>
        )}
      </div>
    );
  };

  const inboxList = showAllInbox ? inbox : inbox.slice(0, PAGE_SIZE);
  const asignadosList = showAllAsignados ? asignados : asignados.slice(0, PAGE_SIZE);
  const completadosList = showAllCompletados ? completados : completados.slice(0, PAGE_SIZE);

  const RowInbox = (r) => (
    <tr key={r.id} className="fade-in">
      <td>{r.createdAt?.toDate?.().toLocaleString?.() || "-"}</td>
      <td className="ellipsis"><MapPin size={14} /> {getFrom(r)}</td>
      <td className="ellipsis"><MapPin size={14} /> {getTo(r)}</td>
      <td className="th-info">{renderInfoChips(r)}</td>
      <td><User size={14} /> {getPax(r) ?? "-"}</td>
      <td>{money(getQuote(r), getCurrency(r))}</td>
      <td className="actions">
        <button className="btn btn--ghost" onClick={() => showDetails(r, true)}>Detalles</button>
        <button className="btn btn--primary" onClick={() => acceptRide(r)} disabled={busyAccept === r.id}>
          {busyAccept === r.id ? "Aceptando…" : "Aceptar"}
        </button>
      </td>
    </tr>
  );

  const RowAsignado = (r) => {
    const phonePretty = clientPhone(r);
    const emailPretty = clientEmail(r);
    const cname = clientName(r) || "—";
    return (
      <tr key={r.id} className="fade-in">
        <td className="mono">{r.code || r.id}</td>
        <td>{r.status}</td>
        <td>{cname}</td>
        <td className="th-info">{renderInfoChips(r)}</td>
        {/* ETA removido */}
        <td className="actions">
          <button className="btn btn--ghost" onClick={() => showDetails(r, false)}>Detalles</button>
          <button className="btn" onClick={() => handleStatus(r.id, "en_route")}>En ruta</button>
          <button className="btn" onClick={() => handleStatus(r.id, "arrived")}>Llegué</button>
          <button className="btn" onClick={() => handleStatus(r.id, "completed")}>Completado</button>
          {/* removidos: ETA y Ubicación */}
          {phonePretty && <button className="btn btn--wa" onClick={() => contactClientByWA(r)}><MessageCircle size={14} /> WhatsApp</button>}
          {emailPretty && <button className="btn btn--mail" onClick={() => contactClientByEmail(r)}><Mail size={14} /> Email</button>}
        </td>
      </tr>
    );
  };

  const RowCompletado = (r) => (
    <tr key={r.id} className="fade-in">
      <td className="mono">{r.code || r.id}</td>
      <td>{r.status}</td>
      <td className="ellipsis"><MapPin size={14} /> {getFrom(r)}</td>
      <td className="ellipsis"><MapPin size={14} /> {getTo(r)}</td>
      <td className="th-info">{renderInfoChips(r)}</td>
      <td>{money(getQuote(r), getCurrency(r))}</td>
      <td className="actions">
        <button className="btn btn--ghost" onClick={() => showDetails(r, false)}>Detalles</button>
      </td>
    </tr>
  );

  /* ==== GATES ==== */
  if (!isConductor) return <div style={{ padding: 16 }}>Solo conductores pueden ver este panel.</div>;
  if (!profileChecked) return <section className="card" style={{ padding: 16 }}>Cargando…</section>;
  if (needsSetup) return <DriverSetup onDone={() => setNeedsSetup(false)} />;
  if (loadingTable) return <div style={{ padding: 16 }}>Cargando…</div>;

  /* ==== UI ==== */
  return (
    <div ref={wrapRef} className="conductor-panel">
      {/* Toasts */}
      <ToastContainer position="top-right" autoClose={1600} newestOnTop closeOnClick pauseOnHover draggable />

      <header className="dash__head">
        <h1 style={{ marginRight: "auto" }}>Panel del Conductor</h1>
        <div className="tabs">
          <button className={`tab ${activeTab === "pendientes" ? "tab--active" : ""}`} onClick={() => setActiveTab("pendientes")}>
            Pendientes <span className="badge">{inbox.length}</span>
          </button>
          <button className={`tab ${activeTab === "asignados" ? "tab--active" : ""}`} onClick={() => setActiveTab("asignados")}>
            Asignados <span className="badge">{asignados.length}</span>
          </button>
          <button className={`tab ${activeTab === "completados" ? "tab--active" : ""}`} onClick={() => setActiveTab("completados")}>
            Completados <span className="badge">{completados.length}</span>
          </button>
          <button className={`tab ${activeTab === "perfil" ? "tab--active" : ""}`} onClick={() => setActiveTab("perfil")}>
            <User size={16}/> Mi Perfil
          </button>
        </div>
        <button
          className="btn btn--danger"
          onClick={async () => {
            try { await logout(); toast.info("👋 Sesión cerrada"); }
            catch (e) { console.error("Error al cerrar sesión:", e); toast.error("❌ Error al cerrar sesión"); }
          }}
        >
          <LogOut size={16} /> Cerrar sesión
        </button>
      </header>

      <div ref={listRef}>
        {activeTab === "pendientes" && (
          <section className="card">
            <h2>Solicitudes (Pendientes)</h2>
            <p className="muted">Acepta un viaje para asignártelo.</p>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Cuándo</th><th>Origen</th><th>Destino</th><th className="th-info">Info</th><th>Pax</th><th>Oferta</th><th></th>
                  </tr>
                </thead>
                <tbody>
                  {inboxList.map(RowInbox)}
                  {inbox.length === 0 && <tr><td colSpan={7} className="empty">No hay solicitudes.</td></tr>}
                </tbody>
              </table>
            </div>
            {inbox.length > PAGE_SIZE && (
              <div className="see-more">
                <button className="btn btn--ghost" onClick={() => setShowAllInbox(v => !v)}>
                  {showAllInbox ? "Ver menos" : `Ver todas (${inbox.length})`}
                </button>
              </div>
            )}
          </section>
        )}

        {activeTab === "asignados" && (
          <section className="card">
            <h2>Mis Viajes (Asignados)</h2>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th><th>Status</th><th>Cliente</th><th className="th-info">Info</th><th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {asignadosList.map(RowAsignado)}
                  {asignados.length === 0 && <tr><td colSpan={5} className="empty">Sin viajes asignados.</td></tr>}
                </tbody>
              </table>
            </div>
            {asignados.length > PAGE_SIZE && (
              <div className="see-more">
                <button className="btn btn--ghost" onClick={() => setShowAllAsignados(v => !v)}>
                  {showAllAsignados ? "Ver menos" : `Ver todos (${asignados.length})`}
                </button>
              </div>
            )}
          </section>
        )}

        {activeTab === "completados" && (
          <section className="card">
            <h2>Completados</h2>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th><th>Status</th><th>Origen</th><th>Destino</th><th className="th-info">Info</th><th>Tarifa</th><th></th>
                  </tr>
                </thead>
                <tbody>
                  {completadosList.map(RowCompletado)}
                  {completados.length === 0 && <tr><td colSpan={7} className="empty">Aún no hay completados.</td></tr>}
                </tbody>
              </table>
            </div>
            {completados.length > PAGE_SIZE && (
              <div className="see-more">
                <button className="btn btn--ghost" onClick={() => setShowAllCompletados(v => !v)}>
                  {showAllCompletados ? "Ver menos" : `Ver todos (${completados.length})`}
                </button>
              </div>
            )}
          </section>
        )}

        {activeTab === "perfil" && (
          <section className="card">
            <h2>Mi Perfil de Conductor</h2>
            {driverProfile ? (
              <div className="profile-details">
                <p><strong>Nombre completo:</strong> {driverProfile.fullName}</p>
                <p><strong>Email:</strong> {user?.email}</p>
                <p><strong>Teléfono:</strong> {driverProfile.phone}</p>
                <h3>Vehículo</h3>
                <p><strong>Marca:</strong> {driverProfile.vehicle?.brand}</p>
                <p><strong>Modelo:</strong> {driverProfile.vehicle?.model}</p>
                <p><strong>Año:</strong> {driverProfile.vehicle?.year}</p>
                <p><strong>Tipo:</strong> {driverProfile.vehicle?.type}</p>
                <p><strong>Capacidad:</strong> {driverProfile.vehicle?.capacity} pasajeros</p>
                <p><strong>Placa:</strong> {driverProfile.plate}</p>
              </div>
            ) : (
              <p>Cargando datos del perfil...</p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
