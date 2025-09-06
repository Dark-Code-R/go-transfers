// src/components/Navbar.jsx
import { useEffect, useMemo, useState } from "react";
import {
  FaBars,
  FaWhatsapp,
  FaTimes,
  FaPhoneAlt,
  FaHome,
  FaTaxi,
  FaClipboardList,
  FaInfoCircle,
  FaMapMarkedAlt
} from "react-icons/fa";
import { HashLink } from "react-router-hash-link";
import anime from "animejs";
import logo from "../assets/Logo-color.webp";
import "../styles/Navbar.css";

// 🔹 Servicio de settings (lee settings/app)
import { getBusinessSettings } from "../services/settingsService";

// util local (por si el servicio no normaliza)
const onlyDigits = (s = "") => s.replace(/\D/g, "");

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  // Config del negocio desde Firestore
  const [biz, setBiz] = useState(null);

  // Cargar settings una vez
  useEffect(() => {
    (async () => {
      try {
        const s = await getBusinessSettings(); // { businessPhone, whatsappNumber, brand? }
        setBiz(s);
      } catch (e) {
        console.error("No se pudo cargar settings/app:", e);
        setBiz(null);
      }
    })();
  }, []);

  // Animación inicial
  useEffect(() => {
    anime({
      targets: ".navbar",
      opacity: [0, 1],
      translateY: [-50, 0],
      duration: 800,
      easing: "easeOutExpo"
    });

    anime({
      targets: ".navbar-logo",
      opacity: [0, 1],
      scale: [0.8, 1],
      delay: 300,
      duration: 800,
      easing: "easeOutElastic(1, .6)"
    });

    anime({
      targets: ".floating-btn",
      translateY: [0, -12],
      duration: 1500,
      direction: "alternate",
      loop: true,
      easing: "easeInOutSine"
    });
  }, []);

  // Animación de sidebar
  useEffect(() => {
    const sidebar = document.querySelector(".sidebar");
    const overlay = document.querySelector(".overlay");
    if (!sidebar || !overlay) return;

    if (isMenuOpen) {
      overlay.style.display = "block";
      sidebar.style.display = "flex";

      anime({
        targets: ".sidebar",
        translateX: ["-100%", 0],
        opacity: [0, 1],
        duration: 500,
        easing: "easeOutExpo"
      });

      anime({
        targets: ".sidebar li",
        opacity: [0, 1],
        translateX: [-20, 0],
        delay: anime.stagger(100, { start: 300 }),
        duration: 500,
        easing: "easeOutQuad"
      });

      anime({
        targets: ".overlay",
        opacity: [0, 1],
        duration: 400,
        easing: "easeOutQuad"
      });

      anime({
        targets: ".sidebar-footer",
        opacity: [0, 1],
        translateY: [12, 0],
        delay: 350,
        duration: 420,
        easing: "easeOutQuad"
      });
    } else {
      anime({
        targets: ".sidebar",
        translateX: [0, "-100%"],
        duration: 400,
        easing: "easeInExpo",
        complete: () => { sidebar.style.display = "none"; }
      });

      anime({
        targets: ".overlay",
        opacity: [1, 0],
        duration: 300,
        easing: "easeInQuad",
        complete: () => { overlay.style.display = "none"; }
      });
    }
  }, [isMenuOpen]);

  // Sticky navbar effect
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Calcula y expone --navH
  useEffect(() => {
    const navEl = document.querySelector(".navbar");
    if (!navEl) return;

    const setVar = () => {
      const h = navEl.offsetHeight || 64;
      document.documentElement.style.setProperty("--navH", `${h}px`);
    };

    setVar();
    const ro = new ResizeObserver(setVar);
    ro.observe(navEl);
    window.addEventListener("resize", setVar, { passive: true });

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", setVar);
    };
  }, []);

  /* ===== Enlaces de contacto ===== */
  const fallbackPhone = "+525628480711"; // tel: permite "+"
  const fallbackWa    = "525628480711";  // wa.me: SOLO dígitos

  // phone para tel: (lo dejamos tal cual venga; tel: soporta "+")
  const phoneHref = `tel:${(biz?.businessPhone || fallbackPhone).trim()}`;

  // whatsapp para wa.me (aseguramos solo dígitos por si el servicio no lo hizo)
  const waNumber = useMemo(
    () => onlyDigits(biz?.whatsappNumber || fallbackWa),
    [biz]
  );

  const waMsg  = encodeURIComponent("Hello! I'd like a transfer quote from Cancun Airport.");
  const waHref = `https://wa.me/${waNumber}?text=${waMsg}`;
  const waDisabled = waNumber.length < 8;

  return (
    <>
      <nav className={`navbar ${isScrolled ? "scrolled" : ""}`}>
        <div className="navbar-container">
          <button
            className="menu-toggle"
            onClick={() => setIsMenuOpen(true)}
            aria-label="Open menu"
          >
            <FaBars size={24} />
          </button>
          <div className="navbar-center">
            <img src={logo} alt="GO TRANSFERS Logo" className="navbar-logo" />
          </div>
        </div>
        <div className="gradient-bar" />
      </nav>

      {/* Overlay */}
      <div className="overlay" onClick={() => setIsMenuOpen(false)} />

      {/* Sidebar */}
      <div className="sidebar" role="dialog" aria-modal="true">
        <button
          className="close-btn"
          onClick={() => setIsMenuOpen(false)}
          aria-label="Close menu"
        >
          <FaTimes size={22} />
        </button>

        <ul className="sidebar-menu">
          <li>
            <HashLink smooth to="/#hero" onClick={() => setIsMenuOpen(false)}>
              <FaHome /> Home
            </HashLink>
          </li>
          <li>
            <HashLink smooth to="/#available-services" onClick={() => setIsMenuOpen(false)}>
              <FaTaxi /> Our Services
            </HashLink>
          </li>
          <li>
            <HashLink smooth to="/#features" onClick={() => setIsMenuOpen(false)}>
              <FaClipboardList /> Why Choose Us
            </HashLink>
          </li>
          <li>
            <HashLink smooth to="/#call-to-action" onClick={() => setIsMenuOpen(false)}>
              <FaInfoCircle /> Book Your Transfer
            </HashLink>
          </li>
          <li>
            <HashLink smooth to="/#destinations" onClick={() => setIsMenuOpen(false)}>
              <FaMapMarkedAlt /> Destinations
            </HashLink>
          </li>
        </ul>

        <div className="sidebar-footer">
          <a href="/login" className="login-sticky" onClick={() => setIsMenuOpen(false)}>
            🔐 Login
          </a>
        </div>

        <div className="sidebar-gradient" />
      </div>

      {/* Floating Buttons */}
      <div className="floating-buttons">
        <a href={phoneHref} className="floating-btn phone-btn" aria-label="Call">
          <FaPhoneAlt size={22} />
        </a>

        <a
          href={waDisabled ? undefined : waHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`floating-btn whatsapp-btn ${waDisabled ? "is-disabled" : ""}`}
          aria-label="WhatsApp"
          onClick={(e) => waDisabled && e.preventDefault()}
          title={waDisabled ? "WhatsApp number not configured" : "WhatsApp"}
        >
          <FaWhatsapp size={22} />
        </a>
      </div>
    </>
  );
}
