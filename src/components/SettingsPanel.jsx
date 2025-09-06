// src/components/SettingsPanel.jsx
import { useEffect, useState } from "react";
import { doc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../config/firebase";
import Swal from "sweetalert2";
import "../styles/Dashboard.css";
import { Save } from "lucide-react";

const SETTINGS_REF = doc(db, "settings", "app");
const PRICING_REF = doc(db, "pricing", "current");

const onlyDigits = (s = "") => s.replace(/\D/g, "");

export default function SettingsPanel() {
  /* ====== Settings (tel/whatsapp) ====== */
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState({ phone: false, wa: false });

  const [businessPhone, setBusinessPhone] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");

  /* ====== Pricing ====== */
  const [pLoading, setPLoading] = useState(true);
  const [pSaving, setPSaving] = useState({});

  const [minFareUSD, setMinFareUSD] = useState(0);
  const [allowOffers, setAllowOffers] = useState(true);

  const [vehicles, setVehicles] = useState({
    standard: { name: "Standard Taxi", baseUSD: 65, maxPassengers: 3 },
    van: { name: "Taxi Van", baseUSD: 120, maxPassengers: 8 },
    vip: { name: "VIP Service", baseUSD: 170, maxPassengers: 5 },
  });

  useEffect(() => {
    (async () => {
      try {
        const sSnap = await getDoc(SETTINGS_REF);
        if (sSnap.exists()) {
          const d = sSnap.data();
          setBusinessPhone(d.businessPhone || "");
          setWhatsappNumber(d.whatsappNumber || "");
        }
        const pSnap = await getDoc(PRICING_REF);
        if (pSnap.exists()) {
          const d = pSnap.data();
          setMinFareUSD(Number(d.minFareUSD ?? 0));
          setAllowOffers(!!d.allowOffers);
          if (d.vehicles) {
            setVehicles((v) => ({
              standard: { ...v.standard, ...(d.vehicles.standard || {}) },
              van: { ...v.van, ...(d.vehicles.van || {}) },
              vip: { ...v.vip, ...(d.vehicles.vip || {}) },
            }));
          }
        }
      } catch (e) {
        console.error(e);
        Swal.fire("Error", "No se pudo cargar la configuración.", "error");
      } finally {
        setLoading(false);
        setPLoading(false);
      }
    })();
  }, []);

  async function ensurePricingDoc() {
    const snap = await getDoc(PRICING_REF);
    if (!snap.exists()) {
      await setDoc(PRICING_REF, {
        allowOffers: true,
        minFareUSD: 100,
        vehicles,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }

  async function saveField(field, value) {
    setSaving((s) => ({ ...s, [field]: true }));
    try {
      await ensurePricingDoc();
      await updateDoc(
        SETTINGS_REF,
        {
          [field]: field === "whatsappNumber" ? onlyDigits(value) : value,
          updatedAt: serverTimestamp(),
        }
      );
      Swal.fire({
        toast: true,
        timer: 1200,
        showConfirmButton: false,
        position: "top-end",
        icon: "success",
        title: "Guardado",
      });
    } catch (e) {
      console.error(e);
      Swal.fire("Error", "No se pudo guardar este campo.", "error");
    } finally {
      setSaving((s) => ({ ...s, [field]: false }));
    }
  }

  async function savePricing(pathKey, value) {
    setPSaving((s) => ({ ...s, [pathKey]: true }));
    try {
      await ensurePricingDoc();
      await updateDoc(PRICING_REF, {
        [pathKey]: value,
        updatedAt: serverTimestamp(),
      });
      Swal.fire({
        toast: true,
        timer: 1100,
        showConfirmButton: false,
        position: "top-end",
        icon: "success",
        title: "Actualizado",
      });
    } catch (e) {
      console.error(e);
      Swal.fire("Error", "No se pudo guardar.", "error");
    } finally {
      setPSaving((s) => ({ ...s, [pathKey]: false }));
    }
  }

  if (loading && pLoading) {
    return (
      <section className="card">
        <div className="empty">Cargando…</div>
      </section>
    );
  }

  return (
    <section className="card">
      <div className="card__head">
        <h2>Ajustes del Negocio</h2>
      </div>

      <div className="settings-grid">
        <label className="settings-label">
          <span>Teléfono de Contacto (visible para clientes)</span>
          <div className="input-group">
            <input
              type="tel"
              value={businessPhone}
              onChange={(e) => setBusinessPhone(e.target.value)}
              placeholder="+52 999 123 4567"
              required
            />
            <button
              type="button"
              className="btn"
              onClick={() => saveField("businessPhone", businessPhone)}
              disabled={saving.phone}
            >
              <Save size={16} /> {saving.phone ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </label>

        <label className="settings-label">
          <span>Número de WhatsApp (solo dígitos, con código de país)</span>
          <div className="input-group">
            <input
              type="text"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="529991234567"
              inputMode="numeric"
              pattern="\d*"
              required
            />
            <button
              type="button"
              className="btn"
              onClick={() => saveField("whatsappNumber", whatsappNumber)}
              disabled={saving.wa}
            >
              <Save size={16} /> {saving.wa ? "Guardando…" : "Guardar"}
            </button>
          </div>
          <small>
            Se usará como: https://wa.me/
            {onlyDigits(whatsappNumber) || "529991234567"}
          </small>
        </label>
      </div>

      <hr className="mt24 mb16" />

      <div className="card__head">
        <h2>Pricing</h2>
      </div>

      <div className="settings-grid">
        <label className="settings-label">
          <span>Min fare (USD)</span>
          <div className="input-group">
            <input
              type="number"
              min="0"
              value={minFareUSD}
              onChange={(e) => setMinFareUSD(Number(e.target.value))}
            />
            <button
              type="button"
              className="btn"
              onClick={() => savePricing("minFareUSD", Number(minFareUSD))}
              disabled={pSaving["minFareUSD"]}
            >
              <Save size={16} /> {pSaving["minFareUSD"] ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </label>

        <label className="settings-label">
          <span>Allow offers</span>
          <div className="input-group">
            <input
              type="checkbox"
              checked={allowOffers}
              onChange={(e) => {
                const val = e.target.checked;
                setAllowOffers(val);
                savePricing("allowOffers", val);
              }}
            />
          </div>
        </label>
      </div>

      <h3 className="mt16">Vehicles</h3>

      <div className="settings-vehicles-grid">
        <div className="sv-header">
          <div>Name</div>
          <div>Base USD</div>
          <div>Max passengers</div>
        </div>

        {Object.keys(vehicles).map((key) => (
          <div key={key} className="sv-row">
            <input
              type="text"
              value={vehicles[key].name}
              onChange={(e) => setVehicles((v) => ({ ...v, [key]: { ...v[key], name: e.target.value } }))}
              placeholder={`${key} name`}
            />
            <input
              type="number"
              min="0"
              value={vehicles[key].baseUSD}
              onChange={(e) => setVehicles((v) => ({ ...v, [key]: { ...v[key], baseUSD: Number(e.target.value) } }))}
            />
            <input
              type="number"
              min="1"
              value={vehicles[key].maxPassengers}
              onChange={(e) => setVehicles((v) => ({ ...v, [key]: { ...v[key], maxPassengers: Number(e.target.value) } }))}
            />
            <button
              type="button"
              className="btn"
              onClick={() => {
                savePricing(`vehicles.${key}.name`, vehicles[key].name);
                savePricing(`vehicles.${key}.baseUSD`, Number(vehicles[key].baseUSD));
                savePricing(`vehicles.${key}.maxPassengers`, Number(vehicles[key].maxPassengers));
              }}
              disabled={
                pSaving[`vehicles.${key}.name`] ||
                pSaving[`vehicles.${key}.baseUSD`] ||
                pSaving[`vehicles.${key}.maxPassengers`]
              }
            >
              <Save size={16} /> {pSaving[`vehicles.${key}.name`] ? "Guardando…" : "Guardar"}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}