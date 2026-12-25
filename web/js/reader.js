// Does the full vibration analysis away from the page, so nothing on screen waits for it.
import { readDay } from './engine/scenario.js';
onmessage = e => { const { id, d } = e.data; postMessage({ id, d, r: readDay(id, d) }); };
