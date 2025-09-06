import "../styles/PartnersLogos.css";

// Importamos los logos desde assets
import logoAsur from "../assets/logos/asur-logo.svg";
import logoPaypal from "../assets/logos/paypal-logo.svg";
import logoSafe from "../assets/logos/safetravels-logo.svg";
import logoMexico from "../assets/logos/mexico-logo.svg";
import logoTripadvisor from "../assets/logos/tripadvisor-logo.svg";

export default function PartnersLogos() {
  const logos = [logoAsur, logoPaypal, logoSafe, logoMexico, logoTripadvisor];

  return (
    <section className="partners-section">
      <div className="partners-wrapper">
        <div className="partners-track">
          {logos.concat(logos).map((logo, index) => (
            <div className="partner-logo" key={index}>
              <img src={logo} alt={`Partner Logo ${index}`} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
