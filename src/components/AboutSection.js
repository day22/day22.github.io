import React from 'react';
import Section from './Section';
import MusicPlayer from './MusicPlayer';
import profilePic from '../public/imgs/profile2.jpg';
import { about, links } from '../data/content';

const AboutSection = () => (
  <Section id="about" label="About" title="Mountains, music, soccer, and good tests">
    <div className="about-grid">
      <div className="about-text">
        {about.paragraphs.map((p) => (
          <p key={p.slice(0, 24)}>{p}</p>
        ))}
        <MusicPlayer trackUrl={links.featuredTrack} />
        <a href={links.soundcloud} target="_blank" rel="noopener noreferrer" className="text-link">
          More of my music on SoundCloud
        </a>
      </div>
      <img src={profilePic} alt="Aidan smiling outside on a sunny day" className="about-photo" />
    </div>
  </Section>
);

export default AboutSection;
