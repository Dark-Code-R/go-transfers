// src/pages/quote/QuoteContent.jsx
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import anime from "animejs";
import "../../styles/styles2/Quote.css";

import taxiCar from "../../assets/pages2/Auto2.png";
import taxiVan from "../../assets/pages2/taxi-van.webp";
import taxiVip from "../../assets/pages2/taxi-vip.webp";

import { getPricing } from "../../services/pricingService";
import { createRideOffer } from "../../services/offersService";

// ===== Fallback local (si no hay pricing en Firestore) =====
const FALLBACK_VEHICLES = {
  standard: { name: "Standard Taxi", img: taxiCar, maxPassengers: 3, baseUSD: 65 },
  van:      { name: "Taxi Van",      img: taxiVan, maxPassengers: 8, baseUSD: 120 },
  vip:      { name: "VIP Service",   img: taxiVip, maxPassengers: 5, baseUSD: 170 },
};
const FALLBACK_MIN = 100;

const isRoundTrip = (tripType = "") => /round\s?trip|round/i.test(tripType);

export default function QuoteContent() {
  const location = useLocation();
  const navigate = useNavigate();
  const { formData } = location.state || {};

  const [pricing, setPricing] = useState(null);
  const [offers, setOffers] = useState({}); // { standard: "90", van: "", ... }
  const [loadingPricing, setLoadingPricing] = useState(true);
  const [errorOffer, setErrorOffer] = useState(null);

  // Guard: no data → back home
  if (!formData) {
    return (
      <div style={{ padding: "2rem", textAlign: "center" }}>
        <h2>No data found!</h2>
        <button
          style={{
            marginTop: "20px",
            padding: "12px 25px",
            fontSize: "16px",
            backgroundColor: "#00becc",
            color: "#fff",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
          }}
          onClick={() => navigate("/")}
        >
          Go Back
        </button>
      </div>
    );
  }

  const passengers = useMemo(
    () => Number(formData.passengers) || 1,
    [formData.passengers]
  );

  // Cargar pricing desde Firestore
  useEffect(() => {
    (async () => {
      try {
        const p = await getPricing();
        setPricing(p);
      } catch (e) {
        console.error("getPricing error:", e);
        setPricing(null);
      } finally {
        setLoadingPricing(false);
      }
    })();
  }, []);

  // Animations
  useEffect(() => {
    anime({ targets: ".quote-header", opacity: [0, 1], translateY: [-16, 0], easing: "easeOutQuad", duration: 700 });
    anime({ targets: ".summary-box", opacity: [0, 1], translateY: [-8, 0], delay: anime.stagger(70, { start: 150 }), duration: 450, easing: "easeOutQuad" });
    anime({ targets: ".quote-card", opacity: [0, 1], translateY: [18, 0], delay: anime.stagger(120, { start: 250 }), duration: 550, easing: "easeOutCubic" });
  }, []);

  const vehicles    = pricing?.vehicles || FALLBACK_VEHICLES;
  const minFareUSD  = pricing?.minFareUSD ?? FALLBACK_MIN;
  const allowOffers = pricing?.allowOffers ?? true;

  // ===== SIN RECARGOS DE ZONA =====
  const quotePriceUSD = (vehicleDef, { tripType = "Arrival" }) => {
    const base = Number(vehicleDef.baseUSD || 0);
    const roundTripFactor = isRoundTrip(tripType) ? 2 : 1; // <- si quieres quitar el x2, cambia a 1
    return Math.round(base * roundTripFactor);
  };

  const handleSelectVehicle = (vehicleId) => {
    const v = vehicles[vehicleId];
    if (!v) return;
    const priceUSD = quotePriceUSD(v, { tripType: formData.tripType });

    navigate("/checkout", {
      state: {
        vehicle: { id: vehicleId, name: v.name, img: v.img, maxPassengers: v.maxPassengers },
        priceUSD,
        trip: formData.tripType,
        passengers,
        from: formData.from,
        to: formData.to,
        isRoundTrip: isRoundTrip(formData.tripType),
      },
    });
  };

  // ------ Make Your Offer ------
  const submitOffer = async (vehicleId) => {
    setErrorOffer(null);

    const raw = (offers[vehicleId] || "").toString().trim();
    const offered = Number(raw);
    if (!raw || isNaN(offered) || offered <= 0) {
      setErrorOffer("Enter a valid amount in USD.");
      return;
    }

    const v = vehicles[vehicleId];
    if (!v) return;

    const recommended = quotePriceUSD(v, { tripType: formData.tripType });

    // 1) Oferta cumple mínimo -> ir a checkout con ese precio
    if (offered >= minFareUSD) {
      navigate("/checkout", {
        state: {
          vehicle: { id: vehicleId, name: v.name, img: v.img, maxPassengers: v.maxPassengers },
          priceUSD: Math.round(offered),
          trip: formData.tripType,
          passengers,
          from: formData.from,
          to: formData.to,
          isRoundTrip: isRoundTrip(formData.tripType),
          isCustomPrice: true,
          originalUSD: recommended,
        },
      });
      return;
    }

    // 2) Oferta por debajo del mínimo -> guardar para revisión de admin
    try {
      await createRideOffer({
        vehicleId,
        vehicleName: v.name,
        offeredUSD: Math.round(offered),
        priceUSD: recommended,
        passengers,
        from: formData.from,
        to: formData.to,
        tripType: formData.tripType,
        contact: null
      });
      alert(`Offer sent! Since it is below the minimum ($${minFareUSD}), an admin will review it.`);
      setOffers((o) => ({ ...o, [vehicleId]: "" }));
    } catch (e) {
      console.error(e);
      setErrorOffer("Could not send your offer. Please try again.");
    }
  };

  return (
    <section className="quote-section">
      <div className="quote-container">
        <header className="quote-header">
          <h1>Select your transfer</h1>
          <p>Choose the service that fits your trip. Prices are per vehicle.</p>
        </header>

        {/* Summary */}
        <div className="quote-summary">
          <div className="summary-box"><strong>Trip:</strong> {formData.tripType}</div>
          <div className="summary-box"><strong>Passengers:</strong> {passengers}</div>
          <div className="summary-box"><strong>From:</strong> {formData.from}</div>
          <div className="summary-box"><strong>To:</strong> {formData.to}</div>
          {!loadingPricing && <div className="summary-box"><strong>Min fare:</strong> ${minFareUSD} USD</div>}
        </div>

        {/* Vehicle cards */}
        <div className="quote-options">
          {Object.entries(vehicles).map(([id, v]) => {
            const price = quotePriceUSD(v, { tripType: formData.tripType });
            const capacityLabel = v.maxPassengers === 1 ? "1 passenger" : `${v.maxPassengers} passengers`;
            const badge = id === "vip" ? "VIP" : "Private";

            return (
              <article key={id} className="quote-card" aria-label={`${v.name} card`}>
                <div className="quote-card-media">
                  <img
                    src={v.img || (id === "standard" ? taxiCar : id === "van" ? taxiVan : taxiVip)}
                    alt={v.name}
                    className="quote-img"
                    loading="lazy"
                  />
                </div>

                <div className="quote-card-body">
                  <div className="card-head">
                    <h3 className="vehicle-name">{v.name}</h3>
                    <span className={`badge ${id}`}>{badge}</span>
                  </div>

                  <p className="vehicle-info">1 vehicle • Capacity: {capacityLabel}</p>

                  <div className="price-row">
                    <span className="price">${price} USD</span>
                    {isRoundTrip(formData.tripType) && (
                      <span className="price-note">Round trip total</span>
                    )}
                  </div>

                  <ul className="perks">
                    <li>Air-conditioned</li>
                    <li>Professional driver</li>
                    <li>Direct transfer</li>
                  </ul>

                  <div className="quote-actions">
                    <button
                      className="book-btn"
                      onClick={() => handleSelectVehicle(id)}
                      aria-label={`Select ${v.name}`}
                    >
                      Select
                    </button>
                  </div>

                  {/* -------- Make your offer -------- */}
                  {allowOffers && (
                    <div className="offer-box" style={{ marginTop: 12 }}>
                      <label className="offer-label">Make your offer (USD)</label>
                      <div className="offer-row">
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={offers[id] || ""}
                          onChange={(e) => setOffers(o => ({ ...o, [id]: e.target.value }))}
                          placeholder={`e.g. ${Math.max(60, Math.round(price * 0.6))}`}
                          className="offer-input"
                        />
                        <button className="offer-btn" onClick={() => submitOffer(id)}>
                          Send offer
                        </button>
                      </div>
                      <small className="offer-hint">
                        Official minimum fare is <strong>${minFareUSD} USD</strong>. Offers below the minimum will be reviewed by an admin.
                      </small>
                      {errorOffer && <div className="offer-error">{errorOffer}</div>}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <footer className="quote-footer">
          {/* Sin recargos, quitamos el disclaimer de zonas */}
          <button className="back-home" onClick={() => navigate("/")}>← Back to Home</button>
        </footer>
      </div>
    </section>
  );
}
