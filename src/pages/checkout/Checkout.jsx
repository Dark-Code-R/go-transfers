// src/pages/checkout/Checkout.jsx
import { useEffect, useRef, useState, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import anime from "animejs";
import "./Checkout.css";

// NUEVO: Importaciones para el campo de teléfono internacional
import PhoneInput from 'react-phone-number-input';
import 'react-phone-number-input/style.css'; // ¡Importante para los estilos básicos!

import { createRideFromCheckout } from "../../services/ridesService";
import { useAuth } from "../../auth/AuthContext";

import { db } from "../../config/firebase";
import { doc, getDoc } from "firebase/firestore";

/* =================== Validación =================== */
const schema = Yup.object({
  fullName: Yup.string().required("Required"),
  email: Yup.string().email("Invalid email").required("Required"),
  
  // MODIFICADO: Nueva validación para el campo de teléfono
  phone: Yup.string()
    .required("A phone number is required")
    .test(
      "is-valid-phone",
      "Please enter a valid phone number",
      (value) => value && value.length >= 10 // Un chequeo simple de longitud es un buen comienzo
    ),

  flight: Yup.string().required("Required"),
  date: Yup.string().required("Required"),
  time: Yup.string().required("Required"),
  paymentMethod: Yup.string().oneOf(["stripe", "paypal", "cash"]).required("Required"),
  special: Yup.string().max(500, "Max 500 chars"),
});

// No hay cambios en estos componentes auxiliares
const Label = ({ children, htmlFor }) => <label className="label" htmlFor={htmlFor}>{children}</label>;
const Input = (props) => <Field {...props} className="input" />;
const Error = (props) => <div className="error"><ErrorMessage {...props} /></div>;

function PaymentCard({ id, label, sub, active, onSelect, mod = "" }) {
  return (
    <button
      type="button"
      className={`payment-card ${mod} ${active ? "payment-card--active" : ""}`}
      onClick={() => onSelect(id)}
      data-anim="item"
      aria-pressed={active}
    >
      <span aria-hidden className="payment-card__dot" />
      <div>
        <div className="payment-card__label">{label}</div>
        <div className="payment-card__sub">{sub}</div>
      </div>
      {active && <span aria-hidden className="payment-card__selected">Selected</span>}
    </button>
  );
}

const toWaDigits = (s = "") => (s || "").toString().replace(/\D/g, "");

/* =================== Componente =================== */
export default function Checkout() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const wrapRef = useRef(null);
  const formRef = useRef(null);
  const { user } = useAuth();

  const [waDigits, setWaDigits] = useState("");
  const [waPretty, setWaPretty] = useState("");

  useEffect(() => {
    if (!state) navigate("/");
  }, [state, navigate]);

  useEffect(() => {
    if (!wrapRef.current || !formRef.current) return;
    anime({ targets: wrapRef.current, opacity: [0, 1], translateY: [-8, 0], duration: 500, easing: "easeOutQuad" });
    anime({
      targets: formRef.current.querySelectorAll("[data-anim='item']"),
      opacity: [0, 1],
      translateY: [8, 0],
      delay: anime.stagger(60, { start: 120 }),
      duration: 420,
      easing: "easeOutCubic",
    });
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const s = await getDoc(doc(db, "settings", "app"));
        if (s.exists()) {
          const data = s.data();
          const raw = data?.whatsappNumber || data?.businessPhone || "";
          const digits = toWaDigits(raw);
          if (digits) {
            setWaDigits(digits);
            setWaPretty(raw);
          }
        }
      } catch (e) {
        console.warn("No se pudo leer settings/app:", e);
      }
    })();
  }, []);

  if (!state) return null;
  const { vehicle, priceUSD, trip, passengers, from, to } = state;

  const waText = useMemo(() => {
    const parts = [
      `Booking request`,
      `${vehicle?.name || "Vehicle"}`,
      `- ${trip || "Trip"}`,
      `- ${passengers || 1} pax`,
      `- From ${from || "-"}`,
      `to ${to || "-"}`,
      `- Total $${priceUSD || 0} USD`
    ];
    return parts.join(" ");
  }, [vehicle?.name, trip, passengers, from, to, priceUSD]);

  const onSubmit = async (values, { setSubmitting }) => {
    try {
      const { rideId, code } = await createRideFromCheckout(
        {
          summary: { tripType: trip, passengers, from, to },
          vehicle: { name: vehicle?.name, priceUSD },
          form: {
            fullName: values.fullName,
            email: values.email,
            phone: values.phone,
            flight: values.flight,
            arrivalDate: values.date,
            arrivalTime: values.time,
            notes: values.special,
            paymentMethod: values.paymentMethod,
            pickupLat: state?.pickupLat ?? null,
            pickupLng: state?.pickupLng ?? null,
            dropoffLat: state?.dropoffLat ?? null,
            dropoffLng: state?.dropoffLng ?? null,
          },
        },
        user
      );

      sessionStorage.setItem("lastBooking", JSON.stringify({
        id: rideId, code,
        vehicle: vehicle?.name, priceUSD, trip, passengers, from, to,
        fullName: values.fullName, email: values.email, phone: values.phone,
      }));

      navigate(`/success?ride=${encodeURIComponent(rideId)}&code=${encodeURIComponent(code)}`, { replace: true });
    } catch (err) {
      console.error("Firestore create error:", err);
      alert(
        err?.code === "permission-denied"
          ? "No se pudo guardar por las reglas de seguridad. (status, code, createdAt son obligatorios)."
          : "We couldn't create your booking. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div ref={wrapRef} className="checkout">
      <div data-anim="item">
        <h1 className="checkout__title">Checkout</h1>
        <p className="checkout__subtitle">
          {vehicle.name} • ${priceUSD} USD • {trip} • {passengers} pax
        </p>
      </div>

      <div data-anim="item" className="card summary" style={{ margin: "12px 0 16px" }}>
        <div className="card__title">Trip summary</div>
        <div>From: {from || "—"}</div>
        <div>To: {to || "—"}</div>
        <div>Passengers: {passengers} • Vehicle: {vehicle.name}</div>
        <div>Total: <strong style={{ color: "var(--turq)" }}>${priceUSD} USD</strong></div>
      </div>

      <Formik
        initialValues={{
          fullName: "", email: "", phone: "",
          flight: "", date: "", time: "",
          special: "", paymentMethod: "stripe",
        }}
        validationSchema={schema}
        onSubmit={onSubmit}
      >
        {({ isSubmitting, values, setFieldValue }) => (
          <Form ref={formRef} className="form">
            {/* Contact */}
            <div className="card">
              <div data-anim="item" className="card__title">Contact information</div>

              <div data-anim="item" className="field">
                <Label htmlFor="fullName">Full name*</Label>
                <Input id="fullName" name="fullName" placeholder="John Smith" />
                <Error name="fullName" />
              </div>

              <div data-anim="item" className="field">
                <Label htmlFor="email">E-mail*</Label>
                <Input id="email" name="email" placeholder="john@email.com" />
                <Error name="email" />
              </div>

              {/* MODIFICADO: Campo de teléfono internacional */}
              <div data-anim="item" className="field">
                <Label htmlFor="phone">WhatsApp / Mobile Phone*</Label>
                <PhoneInput
                  id="phone"
                  name="phone"
                  international
                  defaultCountry="MX" // País que aparece por defecto (ej. México)
                  placeholder="Enter phone number"
                  value={values.phone}
                  // Esta función es clave para que funcione con Formik
                  onChange={value => setFieldValue('phone', value)}
                  className="phone-input-container" // Clase para estilos personalizados
                />
                <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                  We'll use this for SMS or WhatsApp updates.
                </div>
                <Error name="phone" />
              </div>
            </div>

            {/* Flight */}
            <div className="card">
              <div data-anim="item" className="card__title">Flight information</div>
              <div data-anim="item" className="field">
                <Label htmlFor="flight">Arrival airline / Flight*</Label>
                <Input id="flight" name="flight" placeholder="AA123" />
                <Error name="flight" />
              </div>
              <div data-anim="item" style={{ display:"grid", gap:12, gridTemplateColumns:"1fr 1fr" }}>
                <div className="field">
                  <Label htmlFor="date">Arrival date*</Label>
                  <Input id="date" name="date" type="date" />
                  <Error name="date" />
                </div>
                <div className="field">
                  <Label htmlFor="time">Arrival time*</Label>
                  <Input id="time" name="time" type="time" />
                  <Error name="time" />
                </div>
              </div>
              <div data-anim="item" className="field">
                <Label htmlFor="special">Special requests</Label>
                <Field as="textarea" id="special" name="special" rows={3} className="textarea"
                       placeholder="Child booster, bulky luggage, instructions…" />
                <Error name="special" />
              </div>
            </div>

            {/* Payment */}
            <div className="card">
              <div data-anim="item" className="card__title">Payment method*</div>
              <input type="radio" name="paymentMethod" value="stripe"
                     checked={values.paymentMethod==="stripe"} onChange={()=>setFieldValue("paymentMethod","stripe")}
                     hidden readOnly />
              <input type="radio" name="paymentMethod" value="paypal"
                     checked={values.paymentMethod==="paypal"} onChange={()=>setFieldValue("paymentMethod","paypal")}
                     hidden readOnly />
              <input type="radio" name="paymentMethod" value="cash"
                     checked={values.paymentMethod==="cash"} onChange={()=>setFieldValue("paymentMethod","cash")}
                     hidden readOnly />

              <div data-anim="item" role="radiogroup" aria-label="Select payment method" className="payment-grid">
                <PaymentCard id="stripe" label="Pay with card (Stripe)" sub="Visa, MasterCard, Amex"
                  active={values.paymentMethod==="stripe"} onSelect={(id)=>setFieldValue("paymentMethod", id)} />
                <PaymentCard id="paypal" label="Pay with PayPal" sub="PayPal balance or card"
                  active={values.paymentMethod==="paypal"} onSelect={(id)=>setFieldValue("paymentMethod", id)} mod="payment-card--paypal" />
                <PaymentCard id="cash" label="Pay on arrival" sub="Cash at meeting point"
                  active={values.paymentMethod==="cash"} onSelect={(id)=>setFieldValue("paymentMethod", id)} mod="payment-card--cash" />
              </div>
              <Error name="paymentMethod" />
              <div data-anim="item" style={{ fontSize:12, color:"var(--muted)", marginTop:4 }}>
                * Final price may vary if destination is outside standard zones (Tulum, Playa del Carmen, Puerto Morelos apply surcharges).
              </div>
            </div>

            {/* CTAs */}
            <div data-anim="item" style={{ display:"grid", gap:10 }}>
              <button type="submit" disabled={isSubmitting} className="btn btn--primary">
                {isSubmitting ? "Saving…" : "Pay & Confirm"}
              </button>
              <button
                type="button"
                className="btn btn--outline"
                disabled={!waDigits}
                title={waDigits ? `Chat on WhatsApp ${waPretty || waDigits}` : "WhatsApp unavailable"}
                onClick={() => {
                  const url = `https://wa.me/${waDigits}?text=${encodeURIComponent(waText)}`;
                  window.open(url, "_blank");
                }}
              >
                Ask via WhatsApp
              </button>
              <div style={{ textAlign:"center" }}>
                <button type="button" className="btn btn--muted" onClick={() => navigate(-1)}>
                  ← Back
                </button>
              </div>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}