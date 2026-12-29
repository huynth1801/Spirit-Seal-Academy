import Phaser from 'phaser';
import { buildGameConfig } from './game/config';
import { BootScene } from './game/scenes/BootScene';
import { ForestScene } from './game/scenes/ForestScene';
import { HubScene } from './game/scenes/HubScene';
import { PreloadScene } from './game/scenes/PreloadScene';

declare global {
  interface Window { __game?: Phaser.Game }
}
const game = new Phaser.Game(buildGameConfig([BootScene, PreloadScene, HubScene, ForestScene]));
window.__game = game;
