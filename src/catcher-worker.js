/** The Mic catcher's listening, off the main thread: working out a long sound's pitch would hold up the music. */
import { hearCatch } from './catcher.js?v=544';

self.onmessage = (e) => {
  const { x, sr, where } = e.data;
  self.postMessage({ sounds: hearCatch(x, sr), where });
};
