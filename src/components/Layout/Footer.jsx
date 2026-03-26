import { FiHeart } from 'react-icons/fi';
import './Footer.css';

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer-left">
        <span>&copy; {year} <strong>GeoEstate</strong>. All rights reserved.</span>
      </div>
      <div className="footer-right">
        <a href="#">Privacy Policy</a>
        <span className="footer-dot"></span>
        <a href="#">Terms of Service</a>
        <span className="footer-dot"></span>
        <span className="footer-made">
          Made with <FiHeart className="heart-icon" size={13} /> in India
        </span>
      </div>
    </footer>
  );
};

export default Footer;
