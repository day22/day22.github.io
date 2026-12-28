import { lazy } from 'react';

// Every scene on the Scenes page. Add one here and the page grows a switcher.
export const scenes = [
  {
    slug: 'haystack-rock',
    title: 'Haystack Rock',
    place: 'Cannon Beach, Oregon',
    View: lazy(() => import('./haystack/Haystack')),
  },
];
