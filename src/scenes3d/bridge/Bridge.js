import React from 'react';
import wide from '../../public/imgs/bridge-3d-wide.jpg';
import tall from '../../public/imgs/bridge-3d-tall.jpg';
import SceneView from '../../scenes/shared/SceneView';
import { createScene } from './scene';
import { createSound } from './sound';

const still = { wide, tall, alt: 'Looking up at the St. Johns Bridge from Cathedral Park, with friends throwing a frisbee on the lawn' };

const Bridge = (props) => (
  <SceneView
    {...props}
    createScene={createScene}
    createSound={createSound}
    label="Friends throwing a frisbee under the concrete arches of the St. Johns Bridge as pigeons fly through"
    still={still}
  />
);

export default Bridge;
