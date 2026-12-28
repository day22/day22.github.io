import React from 'react';
import wide from '../../public/imgs/arboretum-3d-wide.jpg';
import tall from '../../public/imgs/arboretum-3d-tall.jpg';
import SceneView from '../../scenes/shared/SceneView';
import { createScene } from './scene';
import { createSound } from '../../scenes/arboretum/sound';

const still = { wide, tall, alt: 'Crows diving at a walker in a rubber Dick Cheney mask on an autumn trail' };

const Arboretum = (props) => (
  <SceneView
    {...props}
    createScene={createScene}
    createSound={createSound}
    label="Crows in the Washington Park Arboretum dive-bombing a walker in a rubber Dick Cheney mask"
    still={still}
  />
);

export default Arboretum;
