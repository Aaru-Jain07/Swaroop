// Does the full vibration analysis away from the page, so nothing on screen waits for it.
import { readDay } from './engine/scenario.js';
import { brief } from './engine/live.js';
onmessage = e => { const { id, d, x, fs, opts } = e.data; if (x) postMessage({ live: brief(x, fs, opts) }); else postMessage({ id, d, r: readDay(id, d) }); };
