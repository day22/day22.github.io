import React from 'react';
import wide from '../../public/imgs/bridge-3d-wide.jpg';
import tall from '../../public/imgs/bridge-3d-tall.jpg';
import SceneView from '../../scenes/shared/SceneView';
import { createScene } from './scene';
import { createSound } from './sound';

const still = { wide, tall, alt: 'The St. Johns Bridge high above Cathedral Park, with kei trucks and old wagons crossing its deck' };

const Bridge = (props) => (
  <SceneView
    {...props}
    createScene={createScene}
    createSound={createSound}
    label="Kei trucks, campers and old wagons crossing the St. Johns Bridge, high above friends throwing a frisbee in the park"
    still={still}
  />
);

export default Bridge;
