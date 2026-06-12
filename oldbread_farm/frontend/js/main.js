import { FarmScene } from './scene.js';
import App from './app.js';

const farmScene = new FarmScene();
const app = new App(farmScene);

window.farmScene = farmScene;
window.app = app;

console.log('🌾 老面包的农场 已苏醒');
console.log('🏡 "每一间房子，都是一颗归来的心。"');
