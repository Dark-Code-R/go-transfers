import { useEffect, useRef, useState } from "react";
import anime from "animejs";
import "./CustomSelect.css";

export default function CustomSelect({ value, onChange, options = [] }) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(
    Math.max(0, options.findIndex((o) => o === value))
  );

  const btnRef = useRef(null);
  const popRef = useRef(null);
  const listRef = useRef(null);

  const current = options[activeIdx] ?? options[0];

  // Cerrar al hacer click/pointer afuera
  useEffect(() => {
    const handler = (e) => {
      if (!btnRef.current || !popRef.current) return;
      if (
        !btnRef.current.contains(e.target) &&
        !popRef.current.contains(e.target)
      ) {
        closeWithAnim();
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apertura animada (mount)
  useEffect(() => {
    if (!open || !popRef.current || !listRef.current) return;
    // Popover: aparece con fade + slide + scale
    anime({
      targets: popRef.current,
      opacity: [0, 1],
      translateY: [6, 0],
      scale: [0.98, 1],
      duration: 140,
      easing: "easeOutQuad",
    });

    // Items: stagger sutil
    anime({
      targets: listRef.current.querySelectorAll(".cselect-item"),
      opacity: [0, 1],
      translateY: [4, 0],
      delay: anime.stagger(18),
      duration: 140,
      easing: "easeOutQuad",
    });
  }, [open]);

  // Teclado en el botón
  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      openWithAnim();
      setActiveIdx((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      openWithAnim();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (open) {
        onChange(options[activeIdx]);
        closeWithAnim();
      } else {
        openWithAnim();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeWithAnim();
    }
  };

  // Abrir con animación
  const openWithAnim = () => {
    if (open) return;
    setOpen(true);
    // La animación de entrada se dispara en el useEffect de arriba (cuando open === true)
  };

  // Cerrar con animación (antes de desmontar)
  const closeWithAnim = () => {
    if (!open || !popRef.current) return;
    // Fade-out corto y luego unmount
    anime({
      targets: popRef.current,
      opacity: [1, 0],
      translateY: [0, 6],
      scale: [1, 0.98],
      duration: 120,
      easing: "easeOutQuad",
      complete: () => setOpen(false),
    });
  };

  return (
    <div className="cselect">
      <button
        ref={btnRef}
        type="button"
        className={`cselect-button ${open ? "is-open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? closeWithAnim() : openWithAnim())}
        onKeyDown={handleKeyDown}
      >
        <span className="cselect-label">{value || current}</span>
        <span className="cselect-caret" aria-hidden>
          ▾
        </span>
      </button>

      {open && (
        <div className="cselect-popover" ref={popRef}>
          <ul
            className="cselect-list"
            role="listbox"
            aria-activedescendant={`opt-${activeIdx}`}
            ref={listRef}
          >
            {options.map((opt, idx) => (
              <li key={opt}>
                <button
                  id={`opt-${idx}`}
                  type="button"
                  role="option"
                  className={`cselect-item ${idx === activeIdx ? "is-active" : ""}`}
                  aria-selected={opt === value}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    onChange(opt);
                    closeWithAnim();
                  }}
                >
                  {opt}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
