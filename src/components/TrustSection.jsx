import { Shield } from "lucide-react";
import "../styles/TrustSection.css"; // Asegúrate que exista y esté bien enlazado

export default function TrustSection({ t }) {
  return (
    <section className="trust-section">
      <div className="trust-container">
        <div className="trust-header">
          <h2>{t.trust.title}</h2>
        </div>

        <div className="trust-grid">
          {t.trust.items.map((item, index) => (
            <div key={index} className="trust-item">
              <div className="trust-icon-circle">
                <Shield className="trust-icon" />
              </div>
              <p className="trust-text">{item}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
