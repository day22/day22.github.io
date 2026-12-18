import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGithub, faLinkedin, faSoundcloud } from '@fortawesome/free-brands-svg-icons';
import { links } from '../data/content';
import './Footer.css';

const socials = [
  { href: links.linkedin, label: 'LinkedIn', icon: faLinkedin },
  { href: links.github, label: 'GitHub', icon: faGithub },
  { href: links.soundcloud, label: 'SoundCloud', icon: faSoundcloud },
];

const Footer = () => (
  <footer className="site-footer">
    <div className="container footer-inner">
      <ul className="social-links">
        {socials.map((s) => (
          <li key={s.label}>
            <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label}>
              <FontAwesomeIcon icon={s.icon} size="lg" />
            </a>
          </li>
        ))}
      </ul>
      <p>© {new Date().getFullYear()} Aidan Day · Built and tested in Portland, OR</p>
    </div>
  </footer>
);

export default Footer;
