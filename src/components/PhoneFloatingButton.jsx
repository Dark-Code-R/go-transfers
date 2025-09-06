import { PhoneCall } from 'lucide-react';
import '../styles/FloatingButtons.css';

export default function PhoneFloatingButton() {
  return (
    <a
      href="tel:+525628480711"
      className="phone-float-button"
      aria-label="Call GO TRANSFERS"
    >
      <PhoneCall size={20} />
    </a>
  );
}
