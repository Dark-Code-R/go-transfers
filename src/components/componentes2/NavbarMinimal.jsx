import { useEffect, useState } from "react";
import anime from "animejs";
import logo from "../../assets/Logo-color.webp"; 
import "../../styles/styles2/Navbar.css";

export default function NavbarMinimal() {
  const [isScrolled, setIsScrolled] = useState(false);

  // ✅ Animación inicial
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
  }, []);

  // ✅ Sticky navbar effect
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav className={`navbar ${isScrolled ? "scrolled" : ""}`}>
      <div className="navbar-container">
        <div className="navbar-center">
          <img src={logo} alt="GO TRANSFERS Logo" className="navbar-logo" />
        </div>
      </div>
      <div className="gradient-bar"></div>
    </nav>
  );
}
