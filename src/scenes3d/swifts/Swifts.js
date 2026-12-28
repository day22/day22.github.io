import React from 'react';
import wide from '../../public/imgs/swifts-3d-wide.jpg';
import tall from '../../public/imgs/swifts-3d-tall.jpg';
import SceneView from '../../scenes/shared/SceneView';
import { createScene } from './scene';
import { createSound } from '../../scenes/swifts/sound';

const still = { wide, tall, alt: 'Swifts funneling into the chimney of Chapman Elementary School at dusk' };

const Swifts = (props) => (
  <SceneView
    {...props}
    createScene={createScene}
    createSound={createSound}
    label="Thousands of swifts circling at dusk and funneling into the chimney of Chapman Elementary School"
    still={still}
  />
);

export default Swifts;
