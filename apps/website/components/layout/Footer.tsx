import { OWNER_URL, REPOSITORY_URL } from '@/constants';

import './Footer.css';

export const Footer = () => (
  <footer className="footer">
    <div className="footer__inner">
      <p className="footer__credit">
        Released under the <a href={`${REPOSITORY_URL}/blob/main/LICENSE`}>MIT License</a>. Designed
        and built by <a href={OWNER_URL}>Naimikan</a>.
      </p>
    </div>
  </footer>
);
