import React from 'react';
import wide from '../../public/imgs/campus-3d-wide.jpg';
import tall from '../../public/imgs/campus-3d-tall.jpg';
import SceneView from '../../scenes/shared/SceneView';
import { createScene } from './scene';
import { createSound } from '../../scenes/arboretum/sound';

const still = { wide, tall, alt: 'Crows diving at a walker in a rubber Dick Cheney mask under the cherry blossoms on the University of Washington Quad' };

const Campus = (props) => (
  <SceneView
    {...props}
    createScene={createScene}
    createSound={createSound}
    label="Crows on the University of Washington Quad dive-bombing a walker in a rubber Dick Cheney mask"
    still={still}
  />
);

export default Campus;
