import React from 'react';
import wide from '../../public/imgs/crows-wide.jpg';
import tall from '../../public/imgs/crows-tall.jpg';
import SceneView from '../../scenes/shared/SceneView';
import { createScene } from './scene';
import { createSound } from '../../scenes/crows/sound';

const still = { wide, tall, alt: 'Crows streaming over downtown Portland at dusk and roosting in bare trees' };

const Crows = (props) => (
  <SceneView
    {...props}
    createScene={createScene}
    createSound={createSound}
    label="Thousands of crows streaming over downtown Portland at dusk and settling into bare trees"
    still={still}
  />
);

export default Crows;
