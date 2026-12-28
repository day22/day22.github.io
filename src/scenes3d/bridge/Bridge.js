import React from 'react';
import wide from '../../public/imgs/bridge-3d-wide.jpg';
import tall from '../../public/imgs/bridge-3d-tall.jpg';
import SceneView from '../../scenes/shared/SceneView';
import { createScene } from './scene';
import { createSound } from './sound';

const still = { wide, tall, alt: 'Looking up at the St. Johns Bridge from Cathedral Park, with sun through its concrete arches' };

const Bridge = (props) => (
  <SceneView
    {...props}
    createScene={createScene}
    createSound={createSound}
    label="Pigeons flying through the concrete arches of the St. Johns Bridge on a misty morning"
    still={still}
  />
);

export default Bridge;
