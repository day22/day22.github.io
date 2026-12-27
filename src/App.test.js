import { render, screen, within } from '@testing-library/react';
import App from './App';
import { about, experience, projects } from './data/content';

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

test('illustrates the first three About paragraphs as alternating rows', () => {
  render(<App />);
  const rows = within(screen.getByTestId('about-rows')).getAllByRole('article');
  expect(rows).toHaveLength(3);
  about.cardTags.forEach((tag, i) => {
    expect(rows[i]).toHaveTextContent(tag);
    expect(rows[i]).toHaveTextContent(about.paragraphs[i]);
  });
  expect(screen.getAllByRole('button', { name: /replay/i })).toHaveLength(2);
});

test('shows the still trail picture when the 3D ride cannot run', () => {
  render(<App />);
  expect(screen.getByAltText(/mountain biker on a low-poly downhill trail/i)).toBeInTheDocument();
  expect(screen.queryByRole('slider', { name: /ride the trail/i })).not.toBeInTheDocument();
});
