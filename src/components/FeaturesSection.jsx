// src/components/FeaturesSection.jsx
import { useEffect, useRef, useState } from "react";
import anime from "animejs";
import { FaUserCheck, FaClock, FaCarSide, FaCalendarAlt, FaTimes } from "react-icons/fa";
import "../styles/FeaturesSection.css";

export default function FeaturesSection() {
  const sectionRef = useRef(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState(null);

  const scrollToForm = () => {
    // Puedes reemplazar esto con tu lógica de redirección real.
    console.log("Redirecting to booking form...");
    const formSection = document.getElementById("quotation-form");
    if (formSection) formSection.scrollIntoView({ behavior: "smooth" });
  };

  const handleCardClick = (feature) => {
    setSelectedFeature(feature);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setSelectedFeature(null);
  };

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const headerEls = section.querySelectorAll(".features-header h2, .features-header p, .features-cta");
    const cards = Array.from(section.querySelectorAll(".feature-card"));

    if (!reduceMotion) {
      headerEls.forEach((el) => {
        el.style.opacity = 0;
        el.style.transform = "translateY(-28px)";
      });
      cards.forEach((card) => {
        card.style.opacity = 0;
        card.style.transform = "translateY(32px) scale(0.98)";
      });
    } else {
      headerEls.forEach((el) => { el.style.opacity = 1; el.style.transform = "none"; });
      cards.forEach((card) => { card.style.opacity = 1; card.style.transform = "none"; });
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
            targets: headerEls,
            opacity: [0, 1],
            translateY: [-28, 0],
            delay: anime.stagger(120),
            duration: 800,
          }).add({
            targets: cards,
            opacity: [0, 1],
            translateY: [32, 0],
            scale: [0.98, 1],
            delay: anime.stagger(100, { start: 120 }),
            duration: 850,
          }, "-=200");

          io.unobserve(section);
        });
      },
      { threshold: 0.25 }
    );
    io.observe(section);

    const hoverAnims = new Map();
    const onEnter = (card) => {
      const icon = card.querySelector(".icon");
      const halo = card.querySelector(".halo");
      if (hoverAnims.has(card)) hoverAnims.get(card).pause();
      const anim = anime.timeline({ easing: "easeOutBack", duration: 500 })
        .add({
          targets: card,
          translateY: -8,
          boxShadow: [
            anime.get(card, "boxShadow"),
            "0 14px 30px rgba(0,0,0,0.18)"
          ],
        })
        .add({
          targets: icon,
          scale: [1, 1.08],
          rotate: [0, 6],
          duration: 420,
        }, 0)
        .add({
          targets: halo,
          duration: 0,
          update: () => halo?.style.setProperty("--halo-speed", "9s"),
        }, 0);
      hoverAnims.set(card, anim);
    };

    const onLeave = (card) => {
      const icon = card.querySelector(".icon");
      const halo = card.querySelector(".halo");
      if (hoverAnims.has(card)) hoverAnims.get(card).pause();
      const anim = anime.timeline({ easing: "easeOutExpo", duration: 420 })
        .add({
          targets: card,
          translateY: 0,
          boxShadow: "0 10px 22px rgba(0,0,0,0.12)",
        })
        .add({
          targets: icon,
          scale: 1,
          rotate: 0,
          duration: 380,
        }, 0)
        .add({
          targets: halo,
          duration: 0,
          update: () => halo?.style.setProperty("--halo-speed", "12s"),
        }, 0);
      hoverAnims.set(card, anim);
    };

    cards.forEach((card) => {
      const enter = () => onEnter(card);
      const leave = () => onLeave(card);
      card.addEventListener("mouseenter", enter);
      card.addEventListener("mouseleave", leave);
      card.__enter = enter; card.__leave = leave;
    });

    const onMouseMove = (e) => {
      const rect = section.getBoundingClientRect();
      const mx = (e.clientX - rect.left) / rect.width - 0.5;
      const my = (e.clientY - rect.top) / rect.height - 0.5;
      const strength = 6;
      cards.forEach((card, i) => {
        const wrap = card.querySelector(".icon-wrap");
        if (!wrap) return;
        const depth = 1 + (i % 3) * 0.2;
        const tx = -mx * strength * depth;
        const ty = -my * strength * depth;
        wrap.style.transform = `translate(${tx}px, ${ty}px)`;
      });
    };
    section.addEventListener("mousemove", onMouseMove, { passive: true });

    return () => {
      io.disconnect();
      section.removeEventListener("mousemove", onMouseMove);
      cards.forEach((card) => {
        if (card.__enter) card.removeEventListener("mouseenter", card.__enter);
        if (card.__leave) card.removeEventListener("mouseleave", card.__leave);
        delete card.__enter; delete card.__leave;
      });
      anime.remove(section.querySelectorAll("*"));
    };
  }, []);

  const features = [
    { icon: <FaClock />, title: "Punctuality", text: "Always on time, ensuring a stress-free experience" },
    { icon: <FaCarSide />, title: "Comfort & Safety", text: "Air-conditioned vehicles and professional drivers" },
    { icon: <FaUserCheck />, title: "Round Trip Discounts", text: "Save more when booking round trips in advance" },
    { icon: <FaCalendarAlt />, title: "24/7 Support", text: "Bilingual staff and real-time assistance via WhatsApp" },
  ];

  const carouselFeatures = [...features, ...features]; // Duplica para el carrusel infinito

  return (
    <section id="features" className="features-section" ref={sectionRef}>
      <div className="features-header">
        <h2>Why Choose GO TRANSFERS?</h2>
        <p>Your trusted airport transfer service in Cancún</p>
        <button className="features-cta" onClick={scrollToForm}>
          Book your transfer now!
        </button>
      </div>

      <div className="features-container">
        <div className="features-carousel">
          {carouselFeatures.map((feature, index) => (
            <article key={index} className="feature-card" role="article" aria-label={feature.title} onClick={() => handleCardClick(feature)}>
              <div className="icon-wrap" aria-hidden="true">
                <span className="halo" />
                <div className="icon">{feature.icon}</div>
              </div>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
            </article>
          ))}
        </div>
      </div>

      {modalOpen && selectedFeature && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={closeModal}>
              <FaTimes />
            </button>
            <div className="modal-icon">{selectedFeature.icon}</div>
            <h3>{selectedFeature.title}</h3>
            <p>{selectedFeature.text}</p>
            <button className="modal-cta" onClick={scrollToForm}>
              Book now!
            </button>
          </div>
        </div>
      )}
    </section>
  );
}