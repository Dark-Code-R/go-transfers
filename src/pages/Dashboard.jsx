// src/pages/Dashboard.jsx
import { useEffect, useMemo, useState } from "react";
import { onSnapshot, collection, query, orderBy, doc } from "firebase/firestore";
import { db } from "../config/firebase";
import Swal from "sweetalert2";

import {
  assignRideToDriver, unassignRide, updateRideStatus, deleteRide
} from "../services/ridesService";

import {
  getUsers, createUser, deleteUser, updateUserRole
} from "../services/useService";

import { useAuth } from "../auth/AuthContext";
import { Search, UserCog, Truck, MessageCircle, Mail, Settings, Copy, RefreshCw } from "lucide-react";
import "../styles/Dashboard.css";
import SettingsPanel from "../components/SettingsPanel";

/* 🔔 Toastify (usamos el contenedor global en App.jsx) */
import { toast } from "react-toastify";

/* ===================== Normalización / Helpers ===================== */

// Dirección que puede venir como string/obj/JSON
function fmtAddressValue(v) {
  if (!v) return "—";
  if (typeof v === "string") {
    const s = v.trim();
    if (s.startsWith("{") || s.startsWith("[")) {
      try {
        const o = JSON.parse(s);
        return o.address || o.label || o.text || o.name || o.description || s;
      } catch { return s; }
    }
    return s;
  }
  if (typeof v === "object") {
    return v.address || v.label || v.text || v.name || v.description || JSON.stringify(v);
  }
  return String(v);
}
const onlyDigits = (s = "") => s.replace(/\D/g, "");
const money = (n) =>
  (n == null || Number.isNaN(n))
    ? "—"
    : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

// === Getters unificados (sirven para ambos esquemas) ===
const getFrom = (r) => r?.pickup?.address ?? r?.summary?.from ?? "—";
const getTo   = (r) => r?.dropoff?.address ?? r?.summary?.to  ?? "—";
const getPax  = (r) => r?.pax ?? r?.summary?.passengers ?? null;

function pickStoredFareUSD(r){
  return r.fareUSD ?? r.priceUSD ?? r.price?.usd ?? r.quote?.usd ?? r.quotedUsd ?? r?.vehicle?.priceUSD ?? null;
}
const getNotes = (r) => r?.notes ?? r?.form?.notes ?? "—";

const getClientName  = (r) => r?.pickup?.contact?.name ?? r?.form?.fullName ?? "";
const getClientEmail = (r) => (r?.pickup?.contact?.email ?? r?.form?.email ?? "").toLowerCase();
const getClientPhoneRaw = (r) => r?.pickup?.contact?.phone ?? r?.form?.phone ?? "";
const getClientPhone = (r) => onlyDigits(getClientPhoneRaw(r));

// para búsqueda
const toSearchText = (r) => [
  (r.code || "").toLowerCase(),
  (getFrom(r) || "").toLowerCase(),
  (getTo(r) || "").toLowerCase(),
  (getNotes(r) || "").toLowerCase(),
].join(" ");

// Badges de estado
const STATUS_META = {
  pending:      { text: "Pendiente",  cls: "badge badge-warn" },
  accepted:     { text: "Aceptado",   cls: "badge badge-info" },
  en_route:     { text: "En ruta",    cls: "badge badge-primary" },
  arrived:      { text: "Llegué",     cls: "badge badge-accent" },
  completed:    { text: "Completado", cls: "badge badge-success" },
  canceled:     { text: "Cancelado",  cls: "badge badge-error" },
};
function Badge({ status }) {
  const meta = STATUS_META[status] || { text: status, cls: "badge" };
  return <span className={meta.cls}>{meta.text}</span>;
}

/* Vehículo y estado de conductor (para lista de usuarios y detalles) */
function fmtVehicle(v) {
  if (!v) return "—";
  const leftParts = [];
  if (v.brand) leftParts.push(v.brand);
  if (v.model) leftParts.push(v.model);
  if (v.year)  leftParts.push(v.year);
  const left = leftParts.length ? leftParts.join(" ") : null;
  const right = [];
  if (v.type) right.push(v.type);
  if (Number.isFinite(v.capacity)) right.push(`${v.capacity} pax`);
  return [left, right.length ? `(${right.join(" · ")})` : null].filter(Boolean).join(" ");
}
function driverStatusText(s) {
  if (!s) return "";
  return `[${s}]`;
}

/* ===================== Página ===================== */
export default function Dashboard() {
  const { logout, user } = useAuth();

  // Datos
  const [activeTab, setActiveTab] = useState("viajes");
  const [rides, setRides]     = useState([]);  // rides
  const [users, setUsers]     = useState([]);  // users
  const [drivers, setDrivers] = useState([]);  // users con rol conductor + profile
  const [pricing, setPricing] = useState(null);

  // driver_profiles
  const [driverProfiles, setDriverProfiles] = useState([]);
  const [driverProfileMap, setDriverProfileMap] = useState(new Map()); // uid -> perfil

  // Crear usuario
  const [formUser, setFormUser] = useState({ nombre:"", email:"", telefono:"", rol:"conductor" });
  const [loadingCreateUser, setLoadingCreateUser] = useState(false);

  // Filtros VIAJES
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchText, setSearchText]     = useState("");

  // Carga/refresh
  const [initialLoading, setInitialLoading] = useState(true);
  const [lastUpdatedAt, setLastUpdatedAt]   = useState(Date.now());

  /* ===== Suscripciones en tiempo real ===== */
  useEffect(() => {
    const qRides = query(collection(db, "rides"), orderBy("createdAt", "desc"));
    const unsubRides = onSnapshot(qRides, (snap) => {
      setRides(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLastUpdatedAt(Date.now());
      // toast.info("🚕 Viajes actualizados", { autoClose: 1000 }); // opcional si quieres “ruido”
    });

    const refPricing = doc(db, "pricing", "current");
    const unsubPricing = onSnapshot(refPricing, (snap) => {
      setPricing(snap.exists() ? snap.data() : null);
      setLastUpdatedAt(Date.now());
    });

    const unsubProfiles = onSnapshot(collection(db, "driver_profiles"), (snap) => {
      const arr = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setDriverProfiles(arr);
      const m = new Map();
      arr.forEach(p => m.set(p.id, p));
      setDriverProfileMap(m);
      setLastUpdatedAt(Date.now());
    });

    // primer fetch de usuarios
    (async () => {
      try {
        const list = await getUsers();
        setUsers(list);
        setInitialLoading(false);
        setLastUpdatedAt(Date.now());
      } catch (e) {
        console.error("Error al cargar usuarios:", e);
        setInitialLoading(false);
        toast.error("❌ No se pudo cargar usuarios");
      }
    })();

    return () => {
      unsubRides();
      unsubPricing();
      unsubProfiles();
    };
  }, []);

  // Recalcular drivers uniendo perfil cuando cambien usuarios o perfiles
  useEffect(() => {
    const onlyDrivers = users.filter(u => (u.role || u.rol) === "conductor");
    setDrivers(onlyDrivers.map(u => ({ ...u, profile: driverProfileMap.get(u.id) || null })));
  }, [users, driverProfileMap]);

  // Mapa id -> nombre conductor (con fallback a perfil)
  const driverMap = useMemo(() => {
    const m = new Map();
    users.forEach(u => {
      const prof = driverProfileMap.get(u.id);
      const name = u.displayName || u.nombre || prof?.fullName || u.email || "—";
      m.set(u.id, name);
    });
    return m;
  }, [users, driverProfileMap]);

  // ===== KPIs =====
  const kpis = useMemo(() => {
    const pending   = rides.filter(r => r.status === "pending").length;
    const activo    = rides.filter(r => ["accepted","en_route","arrived"].includes(r.status)).length;
    const done      = rides.filter(r => r.status === "completed").length;
    return { pending, activo, done };
  }, [rides]);

  // ===== Estimador de tarifa =====
  function estimateFareUSD(r){
    if (!pricing) return null;

    // 1) base por vehículo
    const vKey = (r.vehicleType || r.vehicle?.type || "standard").toLowerCase();
    const base = Number(pricing?.vehicles?.[vKey]?.baseUSD ?? 0);

    // 2) recargos por zona (si existen)
    const zFrom = r?.pickup?.zone;
    const zTo   = r?.dropoff?.zone;
    const zMap  = pricing?.zones || {};
    const zFee  = (zFrom && Number(zMap[zFrom]||0) || 0) + (zTo && Number(zMap[zTo]||0) || 0);

    // 3) mínimo
    const min  = Number(pricing?.minFareUSD ?? 0);

    let total = base + zFee;
    if (min) total = Math.max(total, min);

    return Number.isFinite(total) && total > 0 ? total : null;
  }

  // ===== Acciones Admin sobre rides =====
  async function handleAssign(ride, driverUid) {
    if (!driverUid) return;
    try {
      await assignRideToDriver(ride.id, driverUid);
      toast.success("✅ Viaje asignado y aceptado");
    } catch (e) {
      console.error(e);
      toast.error("❌ No se pudo asignar");
    }
  }

  async function handleUnassign(ride) {
    try {
      await unassignRide(ride.id);
      toast.success("↩️ Viaje volvió a pending");
    } catch (e) {
      console.error(e);
      toast.error("❌ No se pudo desasignar");
    }
  }

  async function handleStatus(ride, status) {
    try {
      await updateRideStatus(ride.id, status);
      toast.success(`🚗 Estado: ${STATUS_META[status]?.text || status}`);
    } catch (e) {
      console.error(e);
      toast.error("❌ No se pudo cambiar el estado");
    }
  }

  async function handleDeleteRide(ride) {
    const r = await Swal.fire({
      title:"¿Eliminar viaje?",
      text:"Esta acción no se puede deshacer.",
      showCancelButton:true,
      icon:"warning"
    });
    if (!r.isConfirmed) return;
    try {
      await deleteRide(ride.id);
      toast.success("🗑️ Viaje eliminado");
    } catch (e) {
      console.error(e);
      toast.error("❌ No se pudo eliminar");
    }
  }

  // ===== Usuarios =====
  async function handleCreateUser(e) {
    e.preventDefault();
    setLoadingCreateUser(true);
    try {
      await createUser(formUser);
      setFormUser({ nombre:"", email:"", telefono:"", rol:"conductor" });
      const list = await getUsers();
      setUsers(list);
      toast.success("👤 Usuario creado");
    } catch (e) {
      console.error(e);
      toast.error("❌ No se pudo crear el usuario");
    } finally {
      setLoadingCreateUser(false);
    }
  }

  async function handleDeleteUser(id) {
    const r = await Swal.fire({
      title:"¿Eliminar usuario?",
      text:"No se puede deshacer.",
      icon:"warning",
      showCancelButton:true
    });
    if (!r.isConfirmed) return;
    try {
      await deleteUser(id);
      const list = await getUsers();
      setUsers(list);
      toast.success("🧹 Usuario eliminado");
    } catch (e) {
      console.error(e);
      toast.error("❌ No se pudo eliminar");
    }
  }

  async function handleRoleChange(uid, role) {
    try {
      await updateUserRole(uid, role);
      const list = await getUsers();
      setUsers(list);
      toast.success("🔐 Rol actualizado");
    } catch (e) {
      console.error(e);
      toast.error("❌ No se pudo actualizar el rol");
    }
  }

  // ===== Refresco manual =====
  async function manualRefresh() {
    try {
      const list = await getUsers();
      setUsers(list);
      setLastUpdatedAt(Date.now());
      toast.success("🔄 Actualizado");
    } catch (e) {
      console.error("Error al refrescar manualmente:", e);
      toast.error("❌ No se pudo actualizar");
    }
  }

  // ===== Filtro de Viajes =====
  const filteredRides = useMemo(() => {
    let data = rides;
    if (statusFilter !== "all") data = data.filter(r => r.status === statusFilter);
    if (searchText.trim()) {
      const t = searchText.trim().toLowerCase();
      data = data.filter(r => toSearchText(r).includes(t));
    }
    return data;
  }, [rides, statusFilter, searchText]);

  function showRideDetails(r) {
    const driver = users.find(u => u.id === r.assignedDriverId);
    const prof   = driverProfileMap.get(r.assignedDriverId) || null;

    const dName   = driver?.displayName || driver?.nombre || prof?.fullName || "—";
    const dPhone  = driver?.phone || driver?.telefono || prof?.phone || "—";
    const dEmail  = driver?.email || "—";
    const dStatus = prof?.driverStatus || "—";
    const dVeh    = fmtVehicle(prof?.vehicle);
    const notes   = getNotes(r);

    const hist = (r.statusHistory || []).slice().sort(
      (a,b) => (a.at?.toMillis?.()||0) - (b.at?.toMillis?.()||0)
    );

    const storedFare = pickStoredFareUSD(r);
    const estimated  = storedFare == null ? estimateFareUSD(r) : null;

    const timeline = hist.map(h => {
      const when = h.at?.toDate?.().toLocaleString?.() || "";
      return `<div class="tl-row"><span class="tl-dot"></span><span class="tl-st">${STATUS_META[h.status]?.text || h.status}</span><span class="tl-at">${when}</span><span class="tl-by">by ${h.by||"-"}</span></div>`;
    }).join("");

    const html = `
      <style>
        .rd-section { margin-top:14px; padding-top:12px; border-top:1px dashed rgba(255,255,255,.15); }
        .rd-grid2 { display:grid; grid-template-columns: 1fr 1fr; gap:10px 18px; }
        .rd-grid2 .rd-span { grid-column: 1 / -1; }
        @media (max-width:700px){ .rd-grid2{ grid-template-columns: 1fr; } }
      </style>

      <div class="ride-details">
        <div class="rd-grid">
          <div class="rd-item"><strong class="rd-label">Código:</strong> <span class="rd-value">${r.code || "—"}</span></div>
          <div class="rd-item"><strong class="rd-label">Status:</strong> <span class="badge ${STATUS_META[r.status]?.cls || 'badge'}">${STATUS_META[r.status]?.text || r.status}</span></div>
          <div class="rd-item rd-span"><strong class="rd-label">Origen:</strong> <span class="rd-value">${fmtAddressValue(getFrom(r))}</span></div>
          <div class="rd-item rd-span"><strong class="rd-label">Destino:</strong> <span class="rd-value">${fmtAddressValue(getTo(r))}</span></div>
          <div class="rd-item"><strong class="rd-label">Tarifa:</strong> <span class="rd-value">${storedFare != null ? money(storedFare) : (estimated != null ? money(estimated) + " <i>*estimada</i>" : "—")}</span></div>
        </div>

        <div class="rd-section">
          <h4>Datos del conductor</h4>
          <div class="rd-grid2">
            <div><strong>Nombre:</strong> <span>${dName}</span></div>
            <div><strong>Estado:</strong> <span>${dStatus}</span></div>
            <div class="rd-span"><strong>Vehículo:</strong> <span>${dVeh}</span></div>
            <div><strong>Teléfono:</strong> <span>${dPhone}</span></div>
            <div><strong>Email:</strong> <span>${dEmail}</span></div>
          </div>
        </div>

        <div class="rd-section">
          <h4>Notas</h4>
          <div>${notes || "—"}</div>
        </div>

        <div class="rd-section">
          <h4>Timeline</h4>
          <div class="rd-timeline">${timeline || "Sin historial."}</div>
        </div>
      </div>`;
    Swal.fire({ title:"Detalles del viaje", html, width:760, confirmButtonText:"Cerrar" });
  }

  if (initialLoading) {
    return (
      <div className="dash">
        <section className="card" style={{display:"grid", placeItems:"center", height:180}}>
          <div className="mono" style={{opacity:.8}}>Cargando panel…</div>
        </section>
      </div>
    );
  }

  return (
    <div className="dash">
      <header className="dash__head">
        <h1>Panel de Administración</h1>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 12 }}>
          <div className="tabs">
            <button className={`tab ${activeTab==="viajes"?"tab--active":""}`} onClick={() => setActiveTab("viajes")}>
              <Truck size={16}/> Viajes
            </button>
            <button className={`tab ${activeTab==="usuarios"?"tab--active":""}`} onClick={() => setActiveTab("usuarios")}>
              <UserCog size={16}/> Usuarios
            </button>
            <button className={`tab ${activeTab==="ajustes"?"tab--active":""}`} onClick={() => setActiveTab("ajustes")}>
              <Settings size={16}/> Ajustes
            </button>
          </div>
          {/* 👇 Botón de logout */}
          <button
            className="btn btn--danger"
            onClick={async () => {
              try { await logout(); toast.info("👋 Sesión cerrada"); }
              catch (e) { console.error("Error al cerrar sesión:", e); toast.error("❌ Error al cerrar sesión"); }
            }}
          >
            Cerrar sesión
          </button>
        </div>
      </header>

      {/* KPIs */}
      <section className="kpi">
        <div className="kcard"><div className="klabel">Pendientes</div><div className="kvalue">{kpis.pending}</div></div>
        <div className="kcard"><div className="klabel">En curso</div><div className="kvalue">{kpis.activo}</div></div>
        <div className="kcard"><div className="klabel">Completados</div><div className="kvalue">{kpis.done}</div></div>
      </section>

      {/* VIAJES */}
      {activeTab === "viajes" && (
        <section className="card">
          <div className="card__head">
            <h2>Todos los viajes</h2>
            <div className="filters" style={{marginLeft:"auto"}}>
              <div className="input icon-left">
                <Search size={16}/>
                <input placeholder="Buscar (código, origen, destino…)" value={searchText} onChange={e=>setSearchText(e.target.value)} />
              </div>
              <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>
                <option value="all">Todos</option>
                <option value="pending">Pendientes</option>
                <option value="accepted">Aceptados</option>
                <option value="en_route">En ruta</option>
                <option value="arrived">Llegué</option>
                <option value="completed">Completados</option>
                <option value="canceled">Cancelados</option>
              </select>
              <button className="btn" title="Actualizar" onClick={manualRefresh}>
                <RefreshCw size={14}/> Actualizar
              </button>
              <span className="mono" style={{opacity:.6,fontSize:12,alignSelf:"center"}}>
                Última: {new Date(lastUpdatedAt).toLocaleTimeString()}
              </span>
            </div>
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Status</th>
                  <th>Conductor</th>
                  <th>Origen</th>
                  <th>Destino</th>
                  <th>Notas</th>
                  <th>Tarifa</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredRides.map(r => {
                  const prof = r.assignedDriverId ? driverProfileMap.get(r.assignedDriverId) : null;
                  return (
                    <RideRow
                      key={r.id}
                      ride={{ ...r, _driverProfile: prof }}
                      driverName={driverMap.get(r.assignedDriverId) || "—"}
                      drivers={drivers}
                      onAssign={(uid) => handleAssign(r, uid)}
                      onUnassign={() => handleUnassign(r)}
                      onStatus={(s) => handleStatus(r, s)}
                      onDelete={() => handleDeleteRide(r)}
                      onDetails={() => showRideDetails(r)}
                      estimateFareUSD={estimateFareUSD}
                    />
                  );
                })}
                {filteredRides.length === 0 && <tr><td colSpan={9} className="empty">No hay viajes.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* USUARIOS */}
      {activeTab === "usuarios" && (
        <section className="card">
          <div className="card__head">
            <h2>Usuarios</h2>
            <div className="actions" style={{marginLeft:"auto"}}>
              <button className="btn" title="Actualizar" onClick={manualRefresh}>
                <RefreshCw size={14}/> Actualizar
              </button>
              <span className="mono" style={{opacity:.6,fontSize:12,alignSelf:"center"}}>
                Última: {new Date(lastUpdatedAt).toLocaleTimeString()}
              </span>
            </div>
          </div>

          <h3 className="mt8">Crear Perfil</h3>
          <form className="grid2" onSubmit={handleCreateUser}>
            <input type="text" name="nombre" placeholder="Nombre" value={formUser.nombre} onChange={e=>setFormUser(v=>({...v, nombre:e.target.value}))} required />
            <input type="email" name="email" placeholder="Correo" value={formUser.email} onChange={e=>setFormUser(v=>({...v, email:e.target.value}))} required />
            <input type="text" name="telefono" placeholder="Teléfono" value={formUser.telefono} onChange={e=>setFormUser(v=>({...v, telefono:e.target.value}))} required />
            <select name="rol" value={formUser.rol} onChange={e=>setFormUser(v=>({...v, rol:e.target.value}))}>
              <option value="cliente">Cliente</option>
              <option value="conductor">Conductor</option>
              <option value="admin">Administrador</option>
            </select>
            <button type="submit" className="btn btn--primary" disabled={loadingCreateUser}>
              {loadingCreateUser ? "Creando..." : "Crear Usuario"}
            </button>
          </form>

          <h3 className="mt24">Lista de Usuarios</h3>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Email</th>
                  <th>Teléfono</th>
                  <th>Rol</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => {
                  const role = (u.role || u.rol || "").toLowerCase();
                  const prof = role === "conductor" ? driverProfileMap.get(u.id) : null;
                  return (
                    <UserRow
                      key={u.id}
                      user={{ ...u, _profile: prof }}
                      onDelete={() => handleDeleteUser(u.id)}
                      onChangeRole={(role) => handleRoleChange(u.id, role)}
                      onStats={() => {
                        const myRides = rides.filter(r => r.assignedDriverId === u.id);
                        const counts = myRides.reduce((acc,r)=>{ acc[r.status]=(acc[r.status]||0)+1; return acc; },{});
                        const latest = myRides.slice(0,10).map(r=>`
                          <tr>
                            <td class="mono">${r.code||"—"}</td>
                            <td>${STATUS_META[r.status]?.text || r.status}</td>
                            <td>${fmtAddressValue(getFrom(r))}</td>
                            <td>${fmtAddressValue(getTo(r))}</td>
                          </tr>
                        `).join("");
                        const html = `
                          <div>
                            <p><strong>Viajes asignados:</strong> ${myRides.length}</p>
                            <p><strong>Completados:</strong> ${counts.completed||0} · <strong>En curso:</strong> ${(counts.accepted||0)+(counts.en_route||0)+(counts.arrived||0)} · <strong>Pendientes:</strong> ${counts.pending||0}</p>
                            <h4>Últimos 10</h4>
                            <div class="table-wrap">
                              <table class="table">
                                <thead><tr><th>Código</th><th>Status</th><th>Origen</th><th>Destino</th></tr></thead>
                                <tbody>${latest || '<tr><td colspan="4">Sin viajes.</td></tr>'}</tbody>
                              </table>
                            </div>
                          </div>`;
                        Swal.fire({title:"Historial del conductor", html, width:900, confirmButtonText:"Cerrar"});
                      }}
                    />
                  );
                })}
                {users.length === 0 && <tr><td colSpan={5} className="empty">No hay usuarios.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* AJUSTES */}
      {activeTab === "ajustes" && <SettingsPanel />}
    </div>
  );
}

/* ===================== Filas ===================== */

function RideRow({ ride, driverName, drivers, onAssign, onUnassign, onStatus, onDelete, onDetails, estimateFareUSD }) {
  const [sel, setSel] = useState("");

  const phoneClient = getClientPhoneRaw(ride);
  const emailClient = getClientEmail(ride);
  const notes = getNotes(ride);

  const storedFare = pickStoredFareUSD(ride);
  const estimated  = storedFare == null ? estimateFareUSD?.(ride) : null;
  const fareLabel  = storedFare != null ? money(storedFare) :
                     estimated != null ? money(estimated) + " *" : "—";

  const prof = ride._driverProfile;
  const driverPhone = prof?.phone || "";
  const driverSub = prof
    ? `${driverStatusText(prof.driverStatus)} ${fmtVehicle(prof.vehicle)}${driverPhone ? ` · ${driverPhone}` : ""}`
    : (driverPhone ? driverPhone : "");

  const wa = () => {
    if (!phoneClient) return;
    const n = onlyDigits(phoneClient);
    const from = fmtAddressValue(getFrom(ride));
    const to = fmtAddressValue(getTo(ride));
    const msg = `Hola, confirmamos su servicio ${ride.code || ride.id}: ${from} ➜ ${to}.`;
    window.open(`https://wa.me/${n}?text=${encodeURIComponent(msg)}`,"_blank");
  };
  const mail = () => {
    if (!emailClient) return;
    const sub = `GO Transfers - Servicio ${ride.code || ride.id}`;
    const body = `Detalles del servicio:\n${fmtAddressValue(getFrom(ride))} ➜ ${fmtAddressValue(getTo(ride))}`;
    window.location.href = `mailto:${encodeURIComponent(emailClient)}?subject=${encodeURIComponent(sub)}&body=${encodeURIComponent(body)}`;
  };

  const s = ride.status;

  return (
    <tr>
      <td className="mono">{ride.code || ride.id}</td>
      <td><Badge status={s} /></td>
      <td>
        <div style={{display:"flex", flexDirection:"column"}}>
          <span>{driverName}</span>
          {driverSub && <small className="mono" style={{opacity:.8}}>{driverSub}</small>}
        </div>
      </td>
      <td className="ellipsis">{fmtAddressValue(getFrom(ride))}</td>
      <td className="ellipsis">{fmtAddressValue(getTo(ride))}</td>
      <td>{notes}</td>
      <td className="mono">{fareLabel}</td>
      <td className="actions">
        <button className="btn btn--ghost" onClick={onDetails}>Detalles</button>
        {s === "pending" && (
          <>
            <select value={sel} onChange={e => setSel(e.target.value)}>
              <option value="">Conductor…</option>
              {drivers.map(d => {
                const v = d.profile?.vehicle;
                const label = [
                  d.displayName || d.nombre || d.email,
                  v ? ` - ${fmtVehicle(v)}` : ""
                ].join("");
                return (
                  <option key={d.id} value={d.id}>{label}</option>
                );
              })}
            </select>
            <button className="btn" onClick={() => sel && onAssign(sel)} disabled={!sel}>Asignar</button>
          </>
        )}
        {s !== "pending" && s !== "completed" && s !== "canceled" && (
          <button className="btn" onClick={onUnassign}>Desasignar</button>
        )}
        {s !== "completed" && s !== "canceled" && (
          <>
            <button className="btn" onClick={() => onStatus("accepted")} disabled={s !== "pending" && s !== "canceled"}>Accepted</button>
            <button className="btn" onClick={() => onStatus("en_route")} disabled={s !== "accepted" && s !== "arrived"}>En ruta</button>
            <button className="btn" onClick={() => onStatus("arrived")} disabled={s !== "en_route" && s !== "accepted"}>Llegué</button>
            <button className="btn" onClick={() => onStatus("completed")} disabled={s !== "arrived"}>Completado</button>
          </>
        )}
        <button className="btn btn--danger" onClick={onDelete}>Eliminar</button>
        {phoneClient && <button className="btn btn--wa" onClick={wa}><MessageCircle size={14}/> WA</button>}
        {emailClient && <button className="btn btn--mail" onClick={mail}><Mail size={14}/> Mail</button>}
      </td>
    </tr>
  );
}

function UserRow({ user, onDelete, onChangeRole, onStats }) {
  const role = (user.role || user.rol || "").toLowerCase();
  const isDriver = role === "conductor";
  const prof = user._profile;

  const copyUid = async () => {
    try {
      await navigator.clipboard.writeText(user.id);
      toast.success("📋 UID copiado");
    } catch {}
  };

  return (
    <tr>
      <td>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <div className="avatar">{(user.displayName || user.nombre || "?").slice(0,1).toUpperCase()}</div>
          <div>
            <div>{user.displayName || user.nombre || "—"}</div>
            {isDriver && prof && (
              <small className="mono" style={{opacity:.8}}>
                {fmtVehicle(prof.vehicle)} {prof.driverStatus ? `· ${prof.driverStatus}` : ""}
              </small>
            )}
          </div>
        </div>
      </td>
      <td>{user.email}</td>
      {/* Teléfono: toma de users o de driver_profiles si no hay */}
      <td>{user.phone || user.telefono || prof?.phone || "—"}</td>
      <td>
        <select value={role} onChange={(e)=>onChangeRole(e.target.value)}>
          <option value="cliente">Cliente</option>
          <option value="conductor">Conductor</option>
          <option value="admin">Administrador</option>
        </select>
      </td>
      <td className="actions">
        <button className="btn btn--ghost" title="Copiar UID" onClick={copyUid}><Copy size={14}/></button>
        {isDriver && <button className="btn" onClick={onStats}>Ver historial</button>}
        <button className="btn btn--danger" onClick={onDelete}>Eliminar</button>
      </td>
    </tr>
  );
}
