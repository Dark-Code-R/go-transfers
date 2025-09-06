import Navbar from '../components/componentes2/NavbarMinimal';  // ✅ Desde componentes2
import Footer from '../components/Footer';  // ✅ Desde componentes2
import StickyBanner from '../components/StickyBanner';
import QuoteContent from '../components/componentes2/QuoteContent';

export default function Quote() {
  return (
    <>
      {/* ✅ Navbar fijo */}
      <Navbar />

      {/* ✅ Contenido del Quote */}
      <QuoteContent />

      {/* ✅ Footer y botones flotantes */}
      <Footer />
      
    </>
  );
}
