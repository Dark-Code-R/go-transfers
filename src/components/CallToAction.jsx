// src/components/CallToAction.jsx
import { useEffect, useRef } from "react";
import anime from "animejs";
import "../styles/CallToAction.css";
import mapImage from "../assets/map.webp";
import carsImage from "../assets/grupo-autos2.webp";

export default function CallToAction() {
  const sectionRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const container = section.querySelector(".cta-container");
    const h2 = section.querySelector(".cta-content h2");
    const p = section.querySelector(".cta-content p");
    const btn = section.querySelector(".cta-btn");
    const cars = section.querySelector(".cta-image img");

    // Estado inicial (si no reduce motion)
    if (!reduceMotion) {
      [container, h2, p, btn, cars].forEach((el) => el && (el.style.opacity = 0));
      container && (container.style.transform = "translateY(36px)");
      h2 && (h2.style.transform = "translateX(-32px)");
      p && (p.style.transform = "translateX(-22px)");
      btn && (btn.style.transform = "scale(.92)");
      cars && (cars.style.transform = "translateX(60px)");
    } else {
      [container, h2, p, btn, cars].forEach((el) => el && (el.style.opacity = 1));
      return; // no animamos nada más
    }

    // Reveal on scroll (una sola vez)
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          if (section.dataset.animated === "true") return;
          section.dataset.animated = "true";

          const tl = anime.timeline({ easing: "easeOutExpo" });

          tl.add({
            targets: container,
            opacity: [0, 1],
            translateY: [36, 0],
            duration: 900,
          })
            .add(
              {
                targets: h2,
                opacity: [0, 1],
                translateX: [-32, 0],
                duration: 800,
              },
              "-=400"
            )
            .add(
              {
                targets: p,
                opacity: [0, 1],
                translateX: [-22, 0],
                duration: 700,
              },
              "-=500"
            )
            .add(
              {
                targets: btn,
                opacity: [0, 1],
                scale: [0.92, 1],
                duration: 850,
                easing: "easeOutElastic(1, .6)",
              },
              "-=400"
            )
            .add(
              {
                targets: cars,
                opacity: [0, 1],
                translateX: [60, 0],
                duration: 900,
              },
              "-=600"
            )
            .finished.then(() => {
              // Float loop leve sobre los autos
              if (!cars) return;
              anime({
                targets: cars,
                translateY: [
                  { value: -6, duration: 1600, easing: "easeInOutSine" },
                  { value: 0, duration: 1600, easing: "easeInOutSine" },
                ],
                loop: true,
                autoplay: true,
              });
            });

          io.unobserve(section);
        });
      },
      { threshold: 0.25 }
    );
    io.observe(section);

    // Hover del botón: glow + rebote corto
    const onBtnEnter = () => {
      anime.remove(btn);
      anime({
        targets: btn,
        translateY: -4,
        boxShadow: [
          anime.get(btn, "boxShadow"),
          "0 12px 28px rgba(0,0,0,0.18)",
        ],
        duration: 280,
        easing: "easeOutQuad",
      });
    };
    const onBtnLeave = () => {
      anime.remove(btn);
      anime({
        targets: btn,
        translateY: 0,
        boxShadow: "0 8px 18px rgba(0,0,0,0.12)",
        duration: 260,
        easing: "easeOutQuad",
      });
    };
    btn?.addEventListener("mouseenter", onBtnEnter);
    btn?.addEventListener("mouseleave", onBtnLeave);

    // Parallax sutil de los autos dentro de la sección
    const onMouseMove = (e) => {
      if (!cars) return;
      const rect = section.getBoundingClientRect();
      const mx = (e.clientX - rect.left) / rect.width - 0.5;
      const my = (e.clientY - rect.top) / rect.height - 0.5;
      const strength = 10;
      const tx = mx * strength;
      const ty = my * -strength * 0.6;
      cars.style.transform = `translate(${tx}px, ${ty}px)`; // independiente de anime
    };
    section.addEventListener("mousemove", onMouseMove, { passive: true });

    // Limpieza
    return () => {
      io.disconnect();
      section.removeEventListener("mousemove", onMouseMove);
      btn?.removeEventListener("mouseenter", onBtnEnter);
      btn?.removeEventListener("mouseleave", onBtnLeave);
      anime.remove(section.querySelectorAll("*"));
    };
  }, []);

  const scrollToForm = () => {
    const formSection = document.getElementById("quotation-form");
    if (formSection) formSection.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="call-to-action"
      className="cta-section"
      style={{ backgroundImage: `url(${mapImage})` }}
      ref={sectionRef}
    >
      <div className="cta-container">
        <div className="cta-content">
          <h2>
            BOOK YOUR <span>TRANSFER NOW</span>
          </h2>
          <p>
            Travel in comfort and safety! Book your private transfer in Cancún in just a few minutes.
          </p>
          <button className="cta-btn" onClick={scrollToForm}>
            Book Now
          </button>
        </div>

        <div className="cta-image">
          <img src={carsImage} alt="Go Transfers Cars" />
        </div>
      </div>
    </section>
  );
}
