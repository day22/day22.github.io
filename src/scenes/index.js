import { lazy } from 'react';

// Every scene on the Scenes page, in switcher order. The slug is its link:
// aidanday.com/scenes#slug
export const scenes = [
  {
    slug: 'haystack-rock',
    title: 'Haystack Rock',
    place: 'Cannon Beach, Oregon',
    View: lazy(() => import('./haystack/Haystack')),
  },
  {
    slug: 'chapman-swifts',
    title: 'Chapman swifts',
    place: 'Northwest Portland',
    View: lazy(() => import('./swifts/Swifts')),
  },
  {
    slug: 'downtown-crows',
    title: 'Downtown crows',
    place: 'Willamette River, Portland',
    View: lazy(() => import('./crows/Crows')),
  },
];
