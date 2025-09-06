// src/components/Destinations.jsx
import { useEffect, useRef } from "react";
import anime from "animejs";
import "../styles/Destinations.css";

import destino1 from "../assets/destinos/destino-1.webp";
import destino2 from "../assets/destinos/destino-2.webp";
import destino3 from "../assets/destinos/destino-3.webp";
import destino4 from "../assets/destinos/destino-4.webp";
import destino5 from "../assets/destinos/destino-5.webp";
import destino6 from "../assets/destinos/destino-6.webp";

export default function Destinations() {
  const sectionRef = useRef(null);
  const scrollerRef = useRef(null);

  const destinations = [
    { img: destino1, title: "Cancun to Playa del Carmen" },
    { img: destino2, title: "Cancun to Riviera Maya" },
    { img: destino3, title: "Cancun to Isla Mujeres" },
    { img: destino4, title: "Cancun to Hotel Zone" },
    { img: destino5, title: "Cancun to Tulum" },
    { img: destino6, title: "And many other destinations..." },
  ];

  // Reveal (igual que tenías, sin interferir con el drag)
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const titleEl = section.querySelector(".destinations-title");
    const subtitleEl = section.querySelector(".destinations-subtitle");
    const cards = Array.from(section.querySelectorAll(".destination-card"));

    if (!reduceMotion) {
      titleEl && (titleEl.style.opacity = 0, titleEl.style.transform = "translateY(-28px)");
      subtitleEl && (subtitleEl.style.opacity = 0, subtitleEl.style.transform = "translateY(-18px)");
      cards.forEach((c) => {
        c.style.opacity = 0;
        c.style.transform = "translateY(30px) scale(.98)";
      });
    } else {
      [titleEl, subtitleEl, ...cards].forEach((el) => el && (el.style.opacity = 1, el.style.transform = "none"));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          if (section.dataset.animated === "true") return;
          section.dataset.animated = "true";

          const tl = anime.timeline({ easing: "easeOutExpo" });
          tl.add({
            targets: titleEl,
            opacity: [0, 1],
            translateY: [-28, 0],
            duration: 800,
          })
            .add(
              {
                targets: subtitleEl,
                opacity: [0, 1],
                translateY: [-18, 0],
                duration: 700,
              },
              "-=350"
            )
            .add(
              {
                targets: cards,
                opacity: [0, 1],
                translateY: [30, 0],
                scale: [0.98, 1],
                delay: anime.stagger(90),
                duration: 820,
              },
              "-=200"
            );

          io.unobserve(section);
        });
      },
      { threshold: 0.25 }
    );
    io.observe(section);

    return () => {
      io.disconnect();
      anime.remove(section.querySelectorAll("*"));
    };
  }, []);

  // Drag-to-scroll con inercia
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    let isDown = false;
    let startX = 0;
    let startScroll = 0;
    let lastX = 0;
    let lastT = 0;
    let velocity = 0;
    let rafId = null;

    const stopMomentum = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    };

    const momentumStep = () => {
      // px/s -> por frame (~60fps)
      scroller.scrollLeft -= (velocity / 60);
      velocity *= 0.95; // fricción
      if (Math.abs(velocity) > 5 && scroller.scrollLeft > 0 && scroller.scrollLeft < scroller.scrollWidth - scroller.clientWidth) {
        rafId = requestAnimationFrame(momentumStep);
      } else {
        // fin: reactivamos snap
        scroller.classList.remove("no-snap");
        rafId = null;
      }
    };

    const onPointerDown = (e) => {
      stopMomentum();
      isDown = true;
      scroller.setPointerCapture?.(e.pointerId);
      startX = e.clientX;
      startScroll = scroller.scrollLeft;
      lastX = e.clientX;
      lastT = performance.now();
      scroller.classList.add("dragging", "no-snap");
    };

    const onPointerMove = (e) => {
      if (!isDown) return;
      e.preventDefault();
      const dx = e.clientX - startX;
      scroller.scrollLeft = startScroll - dx;

      const now = performance.now();
      const dt = now - lastT || 16;
      velocity = (e.clientX - lastX) / dt * 1000; // px/s

      lastX = e.clientX;
      lastT = now;
    };

    const onPointerUpOrCancel = (e) => {
      if (!isDown) return;
      isDown = false;
      scroller.releasePointerCapture?.(e.pointerId);
      scroller.classList.remove("dragging");
      stopMomentum();
      // Lanza inercia si hay velocidad
      if (Math.abs(velocity) > 80) {
        rafId = requestAnimationFrame(momentumStep);
      } else {
        scroller.classList.remove("no-snap");
      }
    };

    scroller.addEventListener("pointerdown", onPointerDown, { passive: false });
    scroller.addEventListener("pointermove", onPointerMove, { passive: false });
    scroller.addEventListener("pointerup", onPointerUpOrCancel, { passive: true });
    scroller.addEventListener("pointercancel", onPointerUpOrCancel, { passive: true });
    scroller.addEventListener("pointerleave", onPointerUpOrCancel, { passive: true });

    // Evitar arrastre de imágenes
    const imgs = scroller.querySelectorAll("img");
    imgs.forEach((img) => {
      img.setAttribute("draggable", "false");
      img.style.pointerEvents = "none";
      img.style.userSelect = "none";
      img.style.webkitUserDrag = "none";
    });

    return () => {
      stopMomentum();
      scroller.removeEventListener("pointerdown", onPointerDown);
      scroller.removeEventListener("pointermove", onPointerMove);
      scroller.removeEventListener("pointerup", onPointerUpOrCancel);
      scroller.removeEventListener("pointercancel", onPointerUpOrCancel);
      scroller.removeEventListener("pointerleave", onPointerUpOrCancel);
    };
  }, []);

  return (
    <section id="destinations" className="destinations-section" ref={sectionRef}>
      <h2 className="destinations-title">Cancun Taxis</h2>
      <p className="destinations-subtitle">
        Get to your destination on time with our{" "}
        <span className="highlight">reliable taxis</span>. <br />
        We take you to Playa del Carmen, Riviera Maya, Tulum, and more.
      </p>

      <div className="destinations-carousel">
        <div
          className="destinations-scroller"
          ref={scrollerRef}
          role="region"
          aria-label="Popular destinations"
          tabIndex={0}
        >
          {destinations.map((item, index) => (
            <article
              className="destination-card snap-item"
              key={index}
              role="article"
              aria-label={item.title}
            >
              <div className="destination-media">
                <img
                  src={item.img}
                  alt={item.title}
                  className="destination-img"
                  loading="lazy"
                  decoding="async"
                  sizes="(max-width: 768px) 90vw, (max-width: 1200px) 45vw, 33vw"
                />
                <div className="destination-overlay" aria-hidden="true" />
              </div>
              <h3 className="destination-title">{item.title}</h3>
            </article>
          ))}
        </div>

        {/* Fades laterales opcionales; se ven bien al arrastrar */}
        <div className="edge-fade left" aria-hidden="true" />
        <div className="edge-fade right" aria-hidden="true" />
      </div>
    </section>
  );
}
