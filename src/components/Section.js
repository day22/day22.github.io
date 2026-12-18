import React from 'react';
import useInView from '../hooks/useInView';

// Every section gets a describe() label that "passes" once it scrolls into view.
const Section = ({ id, label, title, children }) => {
  const [ref, inView] = useInView(0.12);
  return (
    <section id={id} ref={ref} className={`section reveal ${inView ? 'is-visible' : ''}`}>
      <div className="container">
        <p className="eyebrow section-label">
          describe('{label}')
          <span className="section-pass" aria-hidden="true"> ✓ passed</span>
        </p>
        <h2>{title}</h2>
        {children}
      </div>
    </section>
  );
};

export default Section;
