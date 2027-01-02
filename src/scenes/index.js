import { lazy } from 'react';

// Every scene on the Scenes page, in switcher order. The slug is its link:
// aidanday.com/scenes#slug. The label is its short name on the switcher, where
// all of them have to fit across a phone.
export const scenes = [
  {
    slug: 'haystack-rock',
    title: 'Haystack Rock',
    label: 'Haystack',
    place: 'Cannon Beach, Oregon',
    hint: 'Drag to look around',
    View: lazy(() => import('../scenes3d/haystack/Haystack')),
  },
  {
    slug: 'chapman-swifts',
    title: 'Chapman swifts',
    label: 'Swifts',
    place: 'Northwest Portland',
    hint: 'Drag to look around',
    View: lazy(() => import('../scenes3d/swifts/Swifts')),
  },
  {
    slug: 'downtown-crows',
    title: 'Downtown crows',
    label: 'Crows',
    place: 'Willamette River, Portland',
    hint: 'Drag to look around',
    View: lazy(() => import('../scenes3d/crows/Crows')),
  },
  {
    slug: 'arboretum-grudge',
    title: 'Crow grudge',
    label: 'Campus',
    place: 'UW Quad, Seattle',
    hint: 'Drag to look around',
    View: lazy(() => import('../scenes3d/campus/Campus')),
  },
  {
    slug: 'st-johns-bridge',
    title: 'St. Johns Bridge',
    label: 'Bridge',
    place: 'Cathedral Park, Portland',
    credit: { text: 'Map data © OpenStreetMap', link: 'https://www.openstreetmap.org/copyright' },
    hint: 'Drag to look around',
    View: lazy(() => import('../scenes3d/bridge/Bridge')),
  },
];
