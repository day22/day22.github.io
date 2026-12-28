import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import App, { Site } from './App';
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

test('shows the first scene on the Scenes page, and links back to the sections', async () => {
  render(
    <MemoryRouter initialEntries={['/scenes']}>
      <Site />
    </MemoryRouter>
  );
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Haystack Rock');
  // No WebGL here, so the still picture stands in.
  expect(await screen.findByAltText(/haystack rock at sunset/i)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Scenes' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('link', { name: 'Projects' })).toHaveAttribute('href', '/#projects');
});

test('opens a scene from its own link and lists the others', async () => {
  render(
    <MemoryRouter initialEntries={['/scenes#downtown-crows']}>
      <Site />
    </MemoryRouter>
  );
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Downtown crows');
  expect(await screen.findByAltText(/crows streaming over downtown portland/i)).toBeInTheDocument();
  const chooser = within(screen.getByRole('navigation', { name: /choose a scene/i }));
  expect(chooser.getAllByRole('link')).toHaveLength(5);
  expect(chooser.getByRole('link', { name: 'Crows' })).toHaveAttribute('aria-current', 'true');
});

test('shows a loader until the chosen scene is ready, even when switching quickly', async () => {
  render(
    <MemoryRouter initialEntries={['/scenes']}>
      <Site />
    </MemoryRouter>
  );
  const status = screen.getAllByRole('status').find((el) => /loading/i.test(el.textContent));
  expect(status).toHaveTextContent('Loading Haystack Rock');
  await screen.findByAltText(/haystack rock at sunset/i);
  expect(status).toBeEmptyDOMElement();

  fireEvent.click(screen.getByRole('link', { name: 'Swifts' }));
  fireEvent.click(screen.getByRole('link', { name: 'Crows' }));
  expect(status).toHaveTextContent('Loading Downtown crows');
  expect(await screen.findByAltText(/crows streaming over downtown portland/i, {}, { timeout: 3000 })).toBeInTheDocument();
  expect(status).toBeEmptyDOMElement();

  // Changing your mind before the old scene is gone brings it straight back.
  fireEvent.click(screen.getByRole('link', { name: 'Swifts' }));
  fireEvent.click(screen.getByRole('link', { name: 'Crows' }));
  expect(status).toBeEmptyDOMElement();
});
