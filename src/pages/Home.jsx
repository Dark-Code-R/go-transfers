import Navbar from '../components/Navbar';
import HeroSection from '../components/HeroSection';
import AvailableServices from '../components/AvailableServices';
import FeaturesSection from '../components/FeaturesSection';
import CallToAction from '../components/CallToAction';
import Destinations from '../components/Destinations';
import StickyBanner from '../components/StickyBanner';
import PartnersLogos from '../components/PartnersLogos';
import Footer from '../components/Footer';
import AnimateOnScroll from '../components/AnimateOnScroll';

export default function Home() {
  return (
    <>
      
      <Navbar />

      {/* Hero (anima contenedor) */}
      <AnimateOnScroll as="section">
        <HeroSection id="hero" />
      </AnimateOnScroll>

      {/*  Banner fijo (si lo usas) */}
      <StickyBanner />

      {/* Servicios (si tus cards tienen clase .service-card hará stagger; si no, anima el contenedor) */}
      <AnimateOnScroll as="section" selector=".service-card">
        <AvailableServices id="available-services" />
      </AnimateOnScroll>

      {/* Por qué elegirnos */}
      <AnimateOnScroll as="section" selector=".feature-card">
        <FeaturesSection id="features" />
      </AnimateOnScroll>

      {/* Call To Action */}
      <AnimateOnScroll as="section">
        <CallToAction id="call-to-action" />
      </AnimateOnScroll>

      {/*  Destinos */}
      <AnimateOnScroll as="section" selector=".destination-item">
        <Destinations id="destinations" />
      </AnimateOnScroll>

      {/*  Logos de Partners */}
      <AnimateOnScroll as="section" selector=".partner-logo">
        <PartnersLogos />
      </AnimateOnScroll>

      {/*  Footer */}
      <Footer />
    </>
  );
}
