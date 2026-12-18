import React from 'react';
import Section from './Section';
import useInView from '../hooks/useInView';
import { experience } from '../data/content';

// Each card's check marks tick in one by one as it scrolls into view.
const JobCard = ({ job }) => {
  const [ref, inView] = useInView(0.2);
  return (
    <article ref={ref} className={`card job-card ${inView ? 'is-visible' : ''}`}>
      <p className="card-label">it('{job.company}')</p>
      <h3>{job.role}</h3>
      <p className="meta">
        <strong>{job.company}</strong> · {job.type} · {job.dates} · {job.location}
      </p>
      <ul className="check-list">
        {job.points.map((point, i) => (
          <li key={point.slice(0, 32)} style={{ '--i': i }}>
            {point}
          </li>
        ))}
      </ul>
    </article>
  );
};

const ExperienceSection = () => (
  <Section id="experience" label="Experience" title="Where I've worked">
    <div className="stack">
      {experience.map((job) => (
        <JobCard key={job.id} job={job} />
      ))}
    </div>
  </Section>
);

export default ExperienceSection;
