import { useRef, useEffect } from "react";
import anime from "animejs";

export default function AnimateOnScroll({
  children,
  as: Tag = "div",
  className = "",
  once = true,
  threshold = 0.25,
  selector, // ej: ".item" para animar elementos internos con stagger
  anim = (els) =>
    anime({
      targets: els,
      translateY: [24, 0],
      opacity: [0, 1],
      delay: anime.stagger(100),
      duration: 700,
      easing: "easeOutExpo",
    }),
  ...rest
}) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current) return;
    const node = ref.current;

    // Establecer estado inicial para evitar parpadeos
    const targets = selector ? node.querySelectorAll(selector) : [node];
    targets.forEach((t) => {
      if (t.dataset.animInit === "1") return;
      t.style.opacity = 0;
      t.style.transform = "translateY(24px)";
      t.dataset.animInit = "1";
    });

    const observer = new IntersectionObserver(
      (entries) => {
        const e = entries[0];
        if (!e.isIntersecting) return;

        // Evita re-ejecutar si ya se animó
        if (node.dataset.animated === "1" && once) {
          observer.unobserve(node);
          return;
        }

        anim(targets);
        node.dataset.animated = "1";
        if (once) observer.unobserve(node);
      },
      { threshold }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [once, threshold, selector, anim]);

  return (
    <Tag ref={ref} className={className} {...rest}>
      {children}
    </Tag>
  );
}
