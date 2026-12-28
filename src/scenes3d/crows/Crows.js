import React from 'react';
import wide from '../../public/imgs/crows-3d-wide.jpg';
import tall from '../../public/imgs/crows-3d-tall.jpg';
import SceneView from '../../scenes/shared/SceneView';
import { createScene } from './scene';
import { createSound } from '../../scenes/crows/sound';

const still = { wide, tall, alt: 'Crows streaming over downtown Portland at dusk toward the West Hills, with the bridges and Mount Hood behind' };

const Crows = (props) => (
  <SceneView
    {...props}
    createScene={createScene}
    createSound={createSound}
    label="Thousands of crows crossing the Willamette from east to west at dusk, over the bridges and downtown Portland, and settling into trees on the West Hills"
    still={still}
  />
);

export default Crows;
