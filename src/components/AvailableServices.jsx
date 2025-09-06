// src/components/AvailableServices.jsx
import { useEffect, useRef } from "react";
import anime from "animejs";
import { MapPin } from "lucide-react";
import "../styles/AvailableServices.css";
import videoAutos from "../assets/videos/Video-Autos2.mp4";

export default function AvailableServices() {
  // grupos <g> de cada carretera
  const roadGroup1 = useRef(null);
  const roadGroup2 = useRef(null);

  const startRef1 = useRef(null);
  const endRef1 = useRef(null);
  const startRef2 = useRef(null);
  const endRef2 = useRef(null);

  // Dibuja carretera: borde + cuerpo + centro (con máscara)
  const drawRoad = (groupEl, startEl, endEl, suffix) => {
    if (!groupEl || !startEl || !endEl) return;

    const card = groupEl.closest(".service-card");
    if (!card) return;

    const s = startEl.getBoundingClientRect();
    const e = endEl.getBoundingClientRect();
    const p = card.getBoundingClientRect();

    const x1 = s.left - p.left + s.width / 2;
    const y1 = s.top  - p.top  + s.height / 2;
    const x2 = e.left - p.left + e.width / 2;
    const y2 = e.top  - p.top  + e.height / 2;

    // Curva suave en “S”
    const midX = (x1 + x2) / 2;
    const offset = Math.max(50, Math.min(90, card.clientHeight * 0.25));
    const d = `M ${x1},${y1} C ${midX},${y1 - offset} ${midX},${y2 + offset} ${x2},${y2}`;

    const edge   = groupEl.querySelector(".road-edge");
    const body   = groupEl.querySelector(".road-body");
    const center = groupEl.querySelector(".road-center");
    const svg    = groupEl.closest("svg");
    const maskP  = svg?.querySelector(`#roadMask${suffix} .mask-body`);

    [edge, body, center, maskP].forEach(el => el && el.setAttribute("d", d));

    // Ancho responsivo
    const base    = Math.max(12, Math.min(26, card.clientWidth * 0.035));
    const wEdge   = base + 6;
    const wBody   = base;
    const wCenter = Math.max(3, base * 0.25);

    edge?.setAttribute("stroke-width",    String(wEdge));
    body?.setAttribute("stroke-width",    String(wBody));
    center?.setAttribute("stroke-width",  String(wCenter));
    maskP?.setAttribute("stroke-width",   String(wBody)); // recorte exacto

    // Animación de trazo (borde + cuerpo)
    const animatePath = (el) => {
      if (!el) return;
      const L = el.getTotalLength();
      el.style.strokeDasharray  = String(L);
      el.style.strokeDashoffset = String(L);
    };
    animatePath(edge);
    animatePath(body);

    if (center) {
      center.style.opacity = "0";
      center.style.strokeDashoffset = "0";
    }

    const tl = anime.timeline({ easing: "easeInOutSine" });
    tl.add({
      targets: [edge, body],
      strokeDashoffset: [anime.setDashoffset, 0],
      duration: 1000,
    })
    .add(
      {
        targets: center,
        opacity: [0, 1],
        duration: 280,
        easing: "easeOutQuad",
      },
      "-=200"
    )
    .add(
      {
        targets: center,
        strokeDashoffset: [-60], // “marchar” guiones una vez al final
        duration: 1200,
        easing: "linear",
      },
      "-=120"
    );
  };

  useEffect(() => {
    const section = document.getElementById("available-services");
    const hasPlayed = { value: false };

    const drawAll = () => {
      drawRoad(roadGroup1.current, startRef1.current, endRef1.current, 1);
      drawRoad(roadGroup2.current, startRef2.current, endRef2.current, 2);
    };

    const playIntro = () => {
      anime({
        targets: ".services-title",
        opacity: [0, 1],
        translateY: [-30, 0],
        duration: 800,
        easing: "easeOutExpo",
      });
      anime({
        targets: ".services-description",
        opacity: [0, 1],
        translateY: [-18, 0],
        delay: 150,
        duration: 700,
        easing: "easeOutExpo",
      });
      anime({
        targets: ".service-card",
        opacity: [0, 1],
        translateY: [40, 0],
        scale: [0.96, 1],
        delay: anime.stagger(250, { start: 250 }),
        duration: 800,
        easing: "easeOutExpo",
      });
    };

    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting && !hasPlayed.value) {
          hasPlayed.value = true;
          drawAll();
          setTimeout(drawAll, 120);  // reflow tras fuentes
          setTimeout(drawAll, 400);  // y tras imágenes
          playIntro();
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.25 });

    if (section) io.observe(section);

    const onResize  = () => hasPlayed.value && drawAll();
    const onOrient  = () => setTimeout(() => hasPlayed.value && drawAll(), 150);
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onOrient);

    return () => {
      io.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onOrient);
    };
  }, []);

  // Pausar video cuando no está a la vista / reduce-motion
  useEffect(() => {
    const vid = document.querySelector(".services-bg-video");
    if (!vid) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduce) { try { vid.pause(); } catch {} return; }
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { vid.play().catch(()=>{}); }
      else { try { vid.pause(); } catch {} }
    }, { threshold: 0.1 });
    io.observe(vid);
    return () => io.disconnect();
  }, []);

  return (
    <section id="available-services" className="services-section">
      {/* Fondo en video */}
      <video className="services-bg-video" autoPlay loop muted playsInline preload="metadata">
        <source src={videoAutos} type="video/mp4" />
      </video>

      <h2 className="services-title">Available Services</h2>
      <p className="services-description">
        Enjoy <strong>premium transfers</strong> with style and comfort.
      </p>

      <div className="services-grid">
        {/* -------- Card 1 -------- */}
        <div className="card-wrapper">
          <div className="card-caption outside">
            <h3 className="service-card-title">To and from the Airport</h3>
            <p className="service-card-sub">(One way or Round trip)</p>
          </div>

          <div className="service-card">
            <svg className="service-svg" aria-hidden="true">
              <defs>
                <linearGradient id="roadGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%"  stopColor="#00b5c2" />
                  <stop offset="100%" stopColor="#00e0ef" />
                </linearGradient>
                <mask id="roadMask1">
                  <path className="mask-body" fill="none" stroke="#fff" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
                </mask>
              </defs>
              <g ref={roadGroup1}>
                <path className="road-edge"   fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <path className="road-body"   fill="none" stroke="url(#roadGrad1)" strokeLinecap="round" strokeLinejoin="round" />
                <path className="road-center" fill="none" mask="url(#roadMask1)" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            </svg>

            <div ref={startRef1} className="marker marker-start">
              <MapPin className="icon" />
              <span>Cancun Airport</span>
            </div>

            <div ref={endRef1} className="marker marker-end">
              <MapPin className="icon" />
              <span>Your Hotel</span>
            </div>
          </div>
        </div>

        {/* -------- Card 2 -------- */}
        <div className="card-wrapper">
          <div className="card-caption outside">
            <h3 className="service-card-title">Point to Point</h3>
            <p className="service-card-sub">(One way or Round trip)</p>
          </div>

          <div className="service-card">
            <svg className="service-svg" aria-hidden="true">
              <defs>
                <linearGradient id="roadGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%"  stopColor="#00b5c2" />
                  <stop offset="100%" stopColor="#00e0ef" />
                </linearGradient>
                <mask id="roadMask2">
                  <path className="mask-body" fill="none" stroke="#fff" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
                </mask>
              </defs>
              <g ref={roadGroup2}>
                <path className="road-edge"   fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <path className="road-body"   fill="none" stroke="url(#roadGrad2)" strokeLinecap="round" strokeLinejoin="round" />
                <path className="road-center" fill="none" mask="url(#roadMask2)" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            </svg>

            <div ref={startRef2} className="marker marker-start">
              <MapPin className="icon" />
              <span>Your Hotel</span>
            </div>

            <div ref={endRef2} className="marker marker-end">
              <MapPin className="icon" />
              <span>Your Next Adventure</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
