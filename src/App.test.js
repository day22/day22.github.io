import { render, screen } from '@testing-library/react';
import App from './App';
import { experience, projects } from './data/content';

// The site is a test suite about Aidan, so it gets real tests too.

test('renders the headline', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Hi, I'm Aidan/);
});

test('lists every job', () => {
  render(<App />);
  experience.forEach((job) => {
    expect(screen.getByRole('heading', { name: job.role })).toBeInTheDocument();
  });
});

test('links every project', () => {
  render(<App />);
  projects.forEach((project) => {
    expect(screen.getByRole('link', { name: project.linkLabel })).toHaveAttribute('href', project.url);
  });
});

test('has a LinkedIn contact link', () => {
  render(<App />);
  expect(screen.getByRole('link', { name: /message me on linkedin/i })).toHaveAttribute(
    'href',
    expect.stringContaining('linkedin.com')
  );
});

test('has a music player with play and SoundCloud link', () => {
  render(<App />);
  expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
  expect(screen.getByRole('slider', { name: 'Volume' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /open on soundcloud/i })).toHaveAttribute(
    'href',
    expect.stringContaining('soundcloud.com')
  );
});
