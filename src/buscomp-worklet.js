// The drum bus compressor as an AudioWorklet (see buscomp.js): settings in and meter readings out by message.
import { BusCompCore } from './buscomp.js?v=544';

class BusComp extends AudioWorkletProcessor {
  constructor() {
    super();
    this.core = new BusCompCore(sampleRate);
    this.port.onmessage = (e) => this.core.set(e.data);
    this.most = 0;
    this.blocks = 0;
    this.told = 0;
  }

  process(inputs, outputs) {
    this.core.process(inputs[0] || [], outputs[0]);
    this.most = Math.max(this.most, this.core.red);
    if (++this.blocks * outputs[0][0].length >= sampleRate / 15) { // (15 readings a second)
      const gr = this.core.on ? this.most : 0;
      if (gr > 0.05 || this.told > 0.05) this.port.postMessage(gr);
      this.told = gr;
      this.most = 0;
      this.blocks = 0;
    }
    return true;
  }
}
registerProcessor('buscomp', BusComp);
