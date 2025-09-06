import { useEffect, useRef } from "react";
import anime from "animejs";
import logoMexico from "../assets/logos/mexico-logo.svg";
import "../styles/Footer.css";

export default function Footer() {
  const footerRef = useRef(null);

  useEffect(() => {
    // Animación con Anime.js
    anime({
      targets: footerRef.current,
      opacity: [0, 1],
      translateY: [50, 0],
      duration: 1200,
      easing: "easeOutExpo",
    });
  }, []);

  return (
    <footer ref={footerRef} className="footer">
      <div className="footer-container">
        <img src={logoMexico} alt="GO TRANSFERS" className="footer-logo" />
        <p className="footer-description">
          GO TRANSFERS es una empresa de transporte privado en Cancún,
          especializada en traslados seguros, cómodos y puntuales.
        </p>
      </div>
      <div className="footer-bottom">
        © 2025 <span className="brand">GO TRANSFERS</span>. Todos los derechos reservados.
      </div>
    </footer>
  );
}
