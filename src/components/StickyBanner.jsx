import { useEffect, useRef, useState, useMemo } from "react";
import { FaTaxi } from "react-icons/fa";
import anime from "animejs";
import "../styles/StickyBanner.css";

export default function StickyBanner() {
  const bannerRef = useRef(null);
  const sentinelRef = useRef(null);
  const [navbarHeight, setNavbarHeight] = useState(64);
  const [isFixed, setIsFixed] = useState(false);
  const isAnimatingRef = useRef(false);

  // Calcula altura del navbar y expone --navH
  useEffect(() => {
    const readNav = () => {
      const nav = document.querySelector(".navbar");
      const h = nav ? nav.offsetHeight : 64;
      setNavbarHeight(h);
      document.documentElement.style.setProperty("--navH", `${h}px`);
    };
    readNav();
    const ro = new ResizeObserver(readNav);
    const nav = document.querySelector(".navbar");
    if (nav) ro.observe(nav);
    window.addEventListener("resize", readNav);
    return () => { window.removeEventListener("resize", readNav); ro.disconnect(); };
  }, []);

  // Umbral bajo el navbar
  const rootMargin = useMemo(() => `-${navbarHeight}px 0px 0px 0px`, [navbarHeight]);

  // Animaciones suaves (in/out)
  const animateIn = (el) => {
    if (isAnimatingRef.current) return;
    isAnimatingRef.current = true;
    anime.timeline({ autoplay: true })
      .add({
        targets: el,
        translateY: [-10, 0],
        opacity: [{ value: 0.85, duration: 0 }, { value: 1, duration: 300 }],
        duration: 420,
        easing: "easeOutCubic",
      })
      .add({
        targets: el,
        // “pop” de sombra sutil
        boxShadow: [
          { value: "0 0 0 rgba(0,0,0,0)", duration: 0 },
          { value: "0 6px 18px rgba(0,0,0,.14)", duration: 260 }
        ],
        duration: 260,
        easing: "easeOutQuad",
        offset: "-=180"
      })
      .finished.then(() => { isAnimatingRef.current = false; });
  };

  const animateOut = (el) => {
    if (isAnimatingRef.current) return;
    isAnimatingRef.current = true;
    anime.timeline({ autoplay: true })
      .add({
        targets: el,
        translateY: [0, -6],
        opacity: [{ value: 1, duration: 0 }, { value: 0.98, duration: 200 }],
        duration: 280,
        easing: "easeInOutCubic",
      })
      .add({
        targets: el,
        boxShadow: "0 4px 10px rgba(0,0,0,.12)", // vuelve a su sombra base
        duration: 200,
        easing: "easeOutQuad",
        offset: "-=180"
      })
      .finished.then(() => { isAnimatingRef.current = false; });
  };

  // Toggle de estado fijo con sentinela
  useEffect(() => {
    if (!sentinelRef.current || !bannerRef.current) return;
    const el = bannerRef.current;

    const io = new IntersectionObserver(([entry]) => {
      const shouldFix = !entry.isIntersecting; // pasó el umbral → fijar
      if (shouldFix && !isFixed) {
        setIsFixed(true);
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          animateIn(el);
        }
      } else if (!shouldFix && isFixed) {
        // vuelve al flujo normal
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          animateOut(el);
        }
        setIsFixed(false);
      }
    }, { threshold: 0, rootMargin });

    io.observe(sentinelRef.current);
    return () => io.disconnect();
  }, [rootMargin, isFixed]);

  return (
    <>
      {/* Sentinela: marca el punto donde el banner debe fijarse */}
      <div ref={sentinelRef} style={{ height: 0 }} />

      <div
        ref={bannerRef}
        className={`sticky-banner ${isFixed ? "is-fixed" : "is-inline"}`}
      >
        <div className="banner-track">
          <span><FaTaxi /> BOOK YOUR TRANSFER NOW • RELIABLE • COMFORTABLE • FAST</span>
          <span><FaTaxi /> BOOK YOUR TRANSFER NOW • RELIABLE • COMFORTABLE • FAST</span>
          <span><FaTaxi /> BOOK YOUR TRANSFER NOW • RELIABLE • COMFORTABLE • FAST</span>
        </div>
      </div>
    </>
  );
}
