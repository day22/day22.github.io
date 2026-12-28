import React from 'react';
import wide from '../../public/imgs/haystack-3d-wide.jpg';
import tall from '../../public/imgs/haystack-3d-tall.jpg';
import SceneView from '../../scenes/shared/SceneView';
import { createScene } from './scene';
import { createSound } from '../../scenes/haystack/sound';

const still = { wide, tall, alt: 'Haystack Rock at sunset, with a large flock of birds over the ocean' };

const Haystack = (props) => (
  <SceneView
    {...props}
    createScene={createScene}
    createSound={createSound}
    label="A large flock of birds folding and turning over Haystack Rock at sunset"
    still={still}
  />
);

export default Haystack;
