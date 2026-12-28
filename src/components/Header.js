import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import './Header.css';

const navItems = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'contact', label: 'Contact' },
];

const Header = ({ onScenes = false }) => {
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState('');

  // Scroll progress bar, styled like a test run filling up.
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Highlight the nav link for the section on screen.
  useEffect(() => {
    setActive('');
    if (onScenes) return undefined;
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    navItems.forEach((item) => {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [onScenes]);

  // Sections live on the home page, so from elsewhere the links go there first.
  const toSection = (id, props, children) =>
    onScenes ? (
      <Link to={`/#${id}`} {...props}>{children}</Link>
    ) : (
      <a href={`#${id}`} {...props}>{children}</a>
    );

  return (
    <header className={`site-header${onScenes ? ' is-over-scene' : ''}`}>
      <div className="container header-inner">
        {toSection(
          'top',
          { className: 'brand' },
          <>
            aidanday.com<span className="cursor" aria-hidden="true">_</span>
          </>
        )}
        <nav aria-label="Main">
          <ul className="nav-list">
            {navItems.map((item) => (
              <li key={item.id}>
                {toSection(
                  item.id,
                  {
                    className: active === item.id ? 'is-active' : '',
                    'aria-current': active === item.id ? 'true' : undefined,
                  },
                  item.label
                )}
              </li>
            ))}
            <li>
              <Link
                to="/scenes"
                className={onScenes ? 'is-active' : ''}
                aria-current={onScenes ? 'page' : undefined}
              >
                Scenes
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      {!onScenes && (
        <div className="scroll-progress" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
      )}
    </header>
  );
};

export default Header;
