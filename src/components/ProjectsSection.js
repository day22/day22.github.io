import React from 'react';
import Section from './Section';
import TrailRide from './trail/TrailRide';
import { projects } from '../data/content';

// Projects with something to play with get a wide card, art beside the text.
const projectArt = { cranked: <TrailRide /> };

const ProjectsSection = () => (
  <Section id="projects" label="Projects" title="Things I've built for fun">
    <div className="project-grid">
      {projects.map((project) => (
        <article key={project.id} className={`card${projectArt[project.id] ? ' card-with-art' : ''}`}>
          {projectArt[project.id]}
          <div>
            <h3>{project.title}</h3>
            <p>{project.description}</p>
            <a href={project.url} target="_blank" rel="noopener noreferrer" className="text-link">
              {project.linkLabel}
            </a>
          </div>
        </article>
      ))}
    </div>
  </Section>
);

export default ProjectsSection;
