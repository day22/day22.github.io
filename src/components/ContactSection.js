import React from 'react';
import Section from './Section';
import { links } from '../data/content';

const ContactSection = () => (
  <Section id="contact" label="Contact" title="Let's talk">
    <p className="lead">The quickest way to reach me is LinkedIn. I'm always happy to talk testing, music, mountains, or the Sounders.</p>
    <div className="button-row">
      <a href={links.linkedin} className="btn btn-solid" target="_blank" rel="noopener noreferrer">Message me on LinkedIn</a>
      <a href={links.github} className="btn btn-outline" target="_blank" rel="noopener noreferrer">GitHub</a>
    </div>
  </Section>
);

export default ContactSection;
