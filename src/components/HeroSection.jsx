import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import carImage from "../assets/Auto-logo.webp";
import routeLine from "../assets/rutas.webp";
import "../styles/HeroSection.css";
import { Minus, Plus, User, MapPin, LocateFixed } from "lucide-react";
import anime from "animejs";
import Swal from "sweetalert2";
import CustomSelect from "./ui/CustomSelect";
import videoBg from "../assets/videos/Video-Cancun.mp4";

const CANCUN_AIRPORT = "Cancun Airport (CUN)";
const YT_VIDEO_ID = "cK6yq-HgMo0";

// SweetAlert helpers
const swal = {
  error: (title, text = "") =>
    Swal.fire({ icon: "error", title, text, confirmButtonColor: "#00becc" }),
  warn: (title, text = "") =>
    Swal.fire({ icon: "warning", title, text, confirmButtonColor: "#00becc" }),
  ok: (title, text = "") =>
    Swal.fire({ icon: "success", title, text, confirmButtonColor: "#00becc" }),
  confirm: async (title, text = "") =>
    Swal.fire({
      icon: "question",
      title,
      html: text,
      showCancelButton: true,
      confirmButtonText: "Apply",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#00becc",
      cancelButtonColor: "#a62595",
      reverseButtons: true,
    }),
  toast: (title, icon = "success") =>
    Swal.fire({
      toast: true,
      position: "top-end",
      showConfirmButton: false,
      timer: 1800,
      timerProgressBar: true,
      icon,
      title,
    }),
};

export default function HeroSection() {
  // UI / animación
  const [passengers, setPassengers] = useState(2);
  const navigate = useNavigate();

  // Hoteles / formulario
  const [hotels, setHotels] = useState([]);
  const [tripType, setTripType] = useState("Round trip");
  const [from, setFrom] = useState(CANCUN_AIRPORT);
  const [to, setTo] = useState("");

  // Autocomplete
  const [focusField, setFocusField] = useState(null);
  const [query, setQuery] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  // Refs para animación/perf
  const sectionRef = useRef(null);
  const bgRef = useRef(null);       
  const routeRef = useRef(null);
  const carRef = useRef(null);
  const formPanelRef = useRef(null);

  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Click outside para cerrar autocomplete
  useEffect(() => {
    const onDown = (e) => {
      if (!formPanelRef.current) return;
      const panel = formPanelRef.current;
      const auto = panel.querySelector(".autocomplete-panel");
      if (auto && !auto.contains(e.target) && !panel.contains(e.target)) {
        setSuggestionsOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  // Cargar hoteles.json (sin swal.toast)
  useEffect(() => {
    (async () => {
      try {
        const r = await fetch("/hoteles.json");
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const data = await r.json();
        setHotels(data);
      } catch (e) {
        setHotels([]);
        console.error(e);
      }
    })();
  }, []);

  // REVEAL ON SCROLL (IntersectionObserver + anime.js)
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const title = section.querySelector(".hero-title");
    const desc = section.querySelector(".hero-description");
    const form = section.querySelector(".form-container");
    const cta = section.querySelector(".quote-button");
    const route = routeRef.current;
    const car = carRef.current;

    if (reduceMotion) return; // deja todo visible con CSS

    // Estado inicial
    [title, desc, form, cta, route, car].forEach((el) => el && (el.style.opacity = 0));
    title && (title.style.transform = "translateX(-36px)");
    desc && (desc.style.transform = "translateX(-22px)");
    form && (form.style.transform = "translateY(36px)");
    cta && (cta.style.transform = "scale(.9)");
    route && (route.style.transform = "translateX(40px)");
    car && (car.style.transform = "translateX(80px)");

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          if (section.dataset.animated === "true") return;
          section.dataset.animated = "true";

          const tl = anime.timeline({ easing: "easeOutExpo" });
          tl.add({
            targets: [title, desc],
            opacity: [0, 1],
            translateX: [(-36), 0],
            delay: anime.stagger(120),
            duration: 900,
          })
            .add(
              {
                targets: form,
                opacity: [0, 1],
                translateY: [36, 0],
                duration: 900,
              },
              "-=400"
            )
            .add(
              {
                targets: cta,
                opacity: [0, 1],
                scale: [0.9, 1],
                duration: 900,
                easing: "easeOutElastic(1, .6)",
              },
              "-=550"
            )
            .add(
              {
                targets: route,
                opacity: [0, 1],
                translateX: [40, 0],
                duration: 800,
              },
              "-=600"
            )
            .add(
              {
                targets: car,
                opacity: [0, 1],
                translateX: [80, 0],
                duration: 800,
              },
              "-=700"
            )
            .finished.then(() => {
              if (!car) return;
              anime({
                targets: car,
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

    return () => {
      io.disconnect();
      anime.remove(section.querySelectorAll("*"));
    };
  }, [reduceMotion]);

  // PARALLAX con rAF (aplicado al contenedor del video, ruta y auto)
  useEffect(() => {
    const bg = bgRef.current;
    const route = routeRef.current;
    const car = carRef.current;
    if (!bg || !route || !car) return;

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY || 0;
        bg.style.transform = `translateY(${y * 0.2}px) scale(${1 + y * 0.00015})`;
        route.style.transform = `translateX(${y * 0.2}px)`;
        car.style.transform = `translateX(${y * 0.3}px)`;
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Hover del botón CTA
  useEffect(() => {
    const btn = sectionRef.current?.querySelector(".quote-button");
    if (!btn || reduceMotion) return;
    const enter = () => {
      anime.remove(btn);
      anime({
        targets: btn,
        translateY: -4,
        boxShadow: [
          anime.get(btn, "boxShadow"),
          "0 12px 28px rgba(0,0,0,0.18)",
        ],
        duration: 260,
        easing: "easeOutQuad",
      });
    };
    const leave = () => {
      anime.remove(btn);
      anime({
        targets: btn,
        translateY: 0,
        boxShadow: "0 8px 18px rgba(0,0,0,0.12)",
        duration: 240,
        easing: "easeOutQuad",
      });
    };
    btn.addEventListener("mouseenter", enter);
    btn.addEventListener("mouseleave", leave);
    return () => {
      btn.removeEventListener("mouseenter", enter);
      btn.removeEventListener("mouseleave", leave);
    };
  }, [reduceMotion]);

  // Micro-animación en focus de inputs (glow sutil)
  useEffect(() => {
    if (reduceMotion) return;
    const panel = formPanelRef.current;
    if (!panel) return;
    const inputs = panel.querySelectorAll(".form-input-icon input");
    const onFocus = (el) => {
      anime({
        targets: el.parentElement,
        boxShadow: "0 0 0 3px rgba(166,37,149,.24)",
        duration: 220,
        easing: "easeOutQuad",
      });
    };
    const onBlur = (el) => {
      anime({
        targets: el.parentElement,
        boxShadow: "0 0 0 0 rgba(0,0,0,0)",
        duration: 220,
        easing: "easeOutQuad",
      });
    };
    inputs.forEach((i) => {
      const f = () => onFocus(i);
      const b = () => onBlur(i);
      i.addEventListener("focus", f);
      i.addEventListener("blur", b);
      i.__f = f;
      i.__b = b;
    });
    return () => {
      inputs.forEach((i) => {
        if (i.__f) i.removeEventListener("focus", i.__f);
        if (i.__b) i.removeEventListener("blur", i.__b);
        delete i.__f; delete i.__b;
      });
    };
  }, [reduceMotion]);

  // Animar panel de autocomplete (cuando abre)
  useEffect(() => {
    const panel = formPanelRef.current?.querySelector(".autocomplete-panel");
    if (!panel || reduceMotion) return;
    if (suggestionsOpen) {
      panel.style.opacity = 0;
      panel.style.transform = "translateY(-6px)";
      anime({
        targets: panel,
        opacity: [0, 1],
        translateY: [-6, 0],
        duration: 200,
        easing: "easeOutQuad",
      });
    }
  }, [suggestionsOpen, reduceMotion]);

  // Lógica tipo de viaje
  useEffect(() => {
    if (tripType === "Arrival") {
      setFrom(CANCUN_AIRPORT);
    } else if (tripType === "Departure") {
      setTo(CANCUN_AIRPORT);
    } else if (tripType === "Round trip") {
      setFrom(CANCUN_AIRPORT);
      setTo("");
    }
  }, [tripType]);

  // Sugerencias filtradas
  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return hotels
      .filter((h) => h.name && h.name.toLowerCase().includes(q))
      .slice(0, 15);
  }, [query, hotels]);

  // Resaltar coincidencias con <mark>
  const renderHighlighted = (name, q) => {
    if (!q) return name;
    const idx = name.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return name;
    const before = name.slice(0, idx);
    const match = name.slice(idx, idx + q.length);
    const after = name.slice(idx + q.length);
    return (
      <>
        {before}
        <mark>{match}</mark>
        {after}
      </>
    );
  };

  // Elegir sugerencia
  const pickSuggestion = (item) => {
    if (focusField === "from") setFrom(item.name);
    else if (focusField === "to") setTo(item.name);
    setSuggestionsOpen(false);
    setQuery("");
    setFocusField(null);
    setActiveIdx(0);
  };

  // Teclado en inputs de autocomplete
  const handleInputKeyDown = (e) => {
    if (!suggestionsOpen) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(suggestions.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = suggestions[activeIdx];
      if (item) pickSuggestion(item);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setSuggestionsOpen(false);
    }
  };

  // Haversine
  const toRad = (deg) => (deg * Math.PI) / 180;
  const haversine = (lat1, lon1, lat2, lon2) => {
    const R = 6371000;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  };

  const geolocErrorMsg = (code) => {
    switch (code) {
      case 1: return "Permission denied. Please allow location access.";
      case 2: return "Position unavailable. Try again near a window.";
      case 3: return "Location request timed out. Try again.";
      default: return "Could not access your location.";
    }
  };

  // GPS → hotel más cercano
  const useMyGPS = () => {
    if (!navigator.geolocation) {
      swal.error("Geolocation not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        if (!hotels.length) {
          swal.warn("No hotels loaded", "Try again in a moment.");
          return;
        }
        let best = null;
        let bestD = Infinity;
        for (const h of hotels) {
          const d = haversine(latitude, longitude, h.lat, h.lon);
          if (d < bestD) { bestD = d; best = h; }
        }
        if (!best) {
          swal.warn("No nearby hotels found");
          return;
        }
        const pretty =
          bestD < 1000 ? `${Math.round(bestD)} m` : `${(bestD / 1000).toFixed(2)} km`;
        const res = await swal.confirm(
          "Nearest hotel detected",
          `<b>${best.name}</b> (~${pretty}).<br/>Do you want to apply it here?`
        );
        if (res.isConfirmed) {
          if (focusField === "from") setFrom(best.name);
          else setTo(best.name);
          swal.toast("Hotel applied");
        }
      },
      (err) => {
        console.error(err);
        swal.error("Location error", geolocErrorMsg(err.code));
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 12000 }
    );
  };

  // Navegar
  const handleGetTaxi = () => {
    if (tripType === "Arrival" || tripType === "Round trip") {
      if (!to?.trim()) {
        swal.warn("Choose your hotel", "Please select your destination.");
        return;
      }
    }
    if (tripType === "Departure") {
      if (!from?.trim() || from === CANCUN_AIRPORT) {
        swal.warn("Choose your hotel", "Please select your origin hotel.");
        return;
      }
    }
    if (tripType === "Transfer One way") {
      if (!from?.trim() || !to?.trim()) {
        swal.warn("Complete the route", "Origin and destination are required.");
        return;
      }
    }
    const formData = { tripType, passengers, from, to };
    swal.ok("Great!", "We’re preparing your quote…").then(() => {
      navigate("/quote", { state: { formData } });
    });
  };

  const handleIncrease = () => setPassengers((p) => Math.min(p + 1, 10));
  const handleDecrease = () => setPassengers((p) => Math.max(p - 1, 1));

  return (
    <header id="hero" className="hero-section" ref={sectionRef}>
      {/* Fondo único: YouTube */}
      <video
        ref={bgRef}
        className="hero-bg-video"
        autoPlay
        loop
        muted
        playsInline
      >
        <source src={videoBg} type="video/mp4" />
      </video>

      <div className="hero-overlay" />

      {/* Contenido principal */}
      <div className="hero-content-wrapper">
        {/* Texto y formulario a la izquierda */}
        <div className="left-panel">
          <div className="hero-presentation">
            <h1 className="hero-title">
              Welcome to <span className="highlight-text">GO TRANSFERS</span>
            </h1>
            <p className="hero-description">
              Private airport transfers in Cancun. Book one-way or round trip
              with professional drivers.
            </p>
          </div>

          <div id="quotation-form" className="form-wrapper">
            <div className="form-container" ref={formPanelRef}>
              <CustomSelect
                value={tripType}
                onChange={(val) => setTripType(val)}
                options={[
                  "Round trip",
                  "Arrival",
                  "Departure",
                  "Transfer One way",
                ]}
              />
              <div className="passenger-control">
                <button type="button" onClick={handleDecrease}>
                  <Minus size={16} />
                </button>
                <span>
                  <User size={16} /> {passengers}
                </span>
                <button type="button" onClick={handleIncrease}>
                  <Plus size={16} />
                </button>
              </div>

              <div className="form-input-icon">
                <input
                  type="text"
                  placeholder="Origin"
                  value={from}
                  onFocus={() => {
                    setFocusField("from");
                    setSuggestionsOpen(true);
                    setQuery("");
                    setActiveIdx(0);
                  }}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFrom(val);
                    setQuery(val);
                    setSuggestionsOpen(true);
                    setActiveIdx(0);
                  }}
                  onKeyDown={handleInputKeyDown}
                  disabled={tripType === "Arrival" || tripType === "Round trip"}
                />
                <MapPin size={16} />
                <button
                  type="button"
                  className="gps-btn"
                  title="Use my GPS"
                  onClick={() => {
                    setFocusField("from");
                    useMyGPS();
                  }}
                >
                  <LocateFixed size={16} />
                </button>
              </div>

              <div className="form-input-icon">
                <input
                  type="text"
                  placeholder="Destination"
                  value={to}
                  onFocus={() => {
                    setFocusField("to");
                    setSuggestionsOpen(true);
                    setQuery("");
                    setActiveIdx(0);
                  }}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTo(val);
                    setQuery(val);
                    setSuggestionsOpen(true);
                    setActiveIdx(0);
                  }}
                  onKeyDown={handleInputKeyDown}
                  disabled={tripType === "Departure"}
                />
                <MapPin size={16} />
                <button
                  type="button"
                  className="gps-btn"
                  title="Use my GPS"
                  onClick={() => {
                    setFocusField("to");
                    useMyGPS();
                  }}
                >
                  <LocateFixed size={16} />
                </button>
              </div>

              {suggestionsOpen && suggestions.length > 0 && (
                <div className="autocomplete-panel">
                  {suggestions.map((s, idx) => (
                    <button
                      key={s.name + idx}
                      className={`autocomplete-item ${
                        idx === activeIdx ? "is-active" : ""
                      }`}
                      type="button"
                      onMouseEnter={() => setActiveIdx(idx)}
                      onMouseDown={() => pickSuggestion(s)}
                    >
                      {renderHighlighted(s.name, query)}
                    </button>
                  ))}
                </div>
              )}

              <button className="quote-button" onClick={handleGetTaxi}>
                Get Taxi
              </button>
            </div>
          </div>
        </div>

        {/* Visuales a la derecha */}
        <div className="right-panel">
          <div className="car-route-wrapper">
            <img
              ref={routeRef}
              src={routeLine}
              alt="Route Line"
              className="route-line"
            />
            <img
              ref={carRef}
              src={carImage}
              alt="Go Transfers Car"
              className="hero-car"
            />
          </div>
        </div>
      </div>
    </header>
  );
}
