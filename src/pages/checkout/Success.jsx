// src/pages/checkout/Success.jsx
import { useEffect, useMemo, useState } from "react";
import { useLocation, Link } from "react-router-dom";
import { db } from "../../config/firebase";
import { doc, getDoc } from "firebase/firestore";

export default function Success() {
  const search = new URLSearchParams(useLocation().search);

  // Compatibilidad con varias formas de llegar
  const rideId  = search.get("ride") || search.get("booking") || search.get("id") || "";
  const urlCode = search.get("code") || "";

  // Datos guardados por Checkout (ver ejemplo de sessionStorage en tu Checkout.jsx)
  const last = useMemo(() => safeParseSession("lastBooking"), []);
  const [code, setCode] = useState(
    urlCode || last?.code || safeGetLS("lastRideCode") || ""
  );
  const [copied, setCopied] = useState(false);

  // Si no recibimos code, intentamos leer por rideId (si las reglas lo permiten)
  useEffect(() => {
    if (code || !rideId) return;
    (async () => {
      try {
        const snap = await getDoc(doc(db, "rides", rideId));
        if (snap.exists()) {
          const c = snap.data()?.code || rideId;
          setCode(c);
          safeSetLS("lastRideCode", c);
        } else {
          setCode(rideId);
        }
      } catch {
        setCode(rideId || ""); // último recurso
      }
    })();
  }, [rideId, code]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code || rideId || "");
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {}
  };

  // Textos “profesionales” con datos si existen
  const traveler = (last?.fullName || "").trim();
  const contactBits = [
    last?.phone ? `WhatsApp ${last.phone}` : null,
    last?.email ? `email ${last.email}` : null,
  ].filter(Boolean);
  const contactLine = contactBits.length ? contactBits.join(" or ") : "WhatsApp or email";

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "40px 16px", textAlign: "center" }}>
      <h1 style={{ color: "#00becc", marginBottom: 8 }}>Booking confirmed</h1>

      {traveler && (
        <p style={{ color: "#cfd8dc", marginTop: 0, marginBottom: 6 }}>
          Thank you, <strong>{traveler}</strong>. We’ve received your request.
        </p>
      )}

      <p style={{ color: "#cfd8dc", margin: 0 }}>Your reference</p>
      <div style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 6 }}>
        <strong style={{ fontSize: 20, letterSpacing: 0.4 }}>{code || rideId || "—"}</strong>
        <button
          onClick={handleCopy}
          className="btn"
          style={{
            padding: "6px 10px",
            borderRadius: 8,
            border: "1px solid rgba(255,255,255,.15)",
            background: "transparent",
            color: "#00becc",
            cursor: "pointer",
          }}
          aria-label="Copy booking reference"
          disabled={!code && !rideId}
        >
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>

      <p style={{ color: "#b0bec5", marginTop: 14 }}>
        Please keep this reference handy. Our dispatch team will contact you within minutes via {contactLine}.
        If you need to make changes, simply reply to our message.
      </p>

      {/* Resumen breve si venimos del checkout */}
      {last && (
        <div
          style={{
            marginTop: 18,
            textAlign: "left",
            display: "inline-block",
            padding: "12px 14px",
            border: "1px solid rgba(255,255,255,.12)",
            borderRadius: 10,
            background: "rgba(255,255,255,.03)",
            maxWidth: 720,
            width: "100%",
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 6, color: "#cfd8dc" }}>Booking summary</div>
          <div style={{ color: "#b0bec5", lineHeight: 1.5 }}>
            {last.from && last.to && (
              <div>
                <strong>Route:</strong> {last.from} → {last.to}
              </div>
            )}
            {(last.vehicle || last.passengers) && (
              <div>
                <strong>Vehicle / Pax:</strong> {last.vehicle || "—"}{last.passengers ? ` · ${last.passengers} pax` : ""}
              </div>
            )}
            {last.priceUSD != null && (
              <div>
                <strong>Total:</strong> ${last.priceUSD} USD
              </div>
            )}
          </div>
        </div>
      )}

      <Link to="/" style={{ display: "inline-block", marginTop: 18, color: "#00becc" }}>
        ← Book another transfer
      </Link>
    </div>
  );
}

/* ---------- helpers ---------- */
function safeParseSession(key) {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function safeGetLS(k) {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function safeSetLS(k, v) {
  try {
    localStorage.setItem(k, v);
  } catch {}
}
