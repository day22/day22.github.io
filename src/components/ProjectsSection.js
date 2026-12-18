import React from 'react';
import Section from './Section';
import { projects } from '../data/content';

const ProjectsSection = () => (
  <Section id="projects" label="Projects" title="Things I've built for fun">
    <div className="project-grid">
      {projects.map((project) => (
        <article key={project.id} className="card">
          <h3>{project.title}</h3>
          <p>{project.description}</p>
          <a href={project.url} target="_blank" rel="noopener noreferrer" className="text-link">
            {project.linkLabel}
          </a>
        </article>
      ))}
    </div>
  </Section>
);

export default ProjectsSection;
