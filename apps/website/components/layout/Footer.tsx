import { OWNER_URL } from '@/constants';

import './Footer.css';

export const Footer = () => (
  <footer className="footer">
    <div className="footer__inner">
      <p className="footer__credit">
        Designed and built by <a href={OWNER_URL}>Naimikan</a>.
      </p>
    </div>
  </footer>
);
