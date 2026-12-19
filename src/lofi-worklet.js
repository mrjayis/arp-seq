// The lo-fi insert as an AudioWorklet: bits and sample rate (see lofi.js), set by message.
import { LofiCore } from './lofi.js?v=522';

class Lofi extends AudioWorkletProcessor {
  constructor() {
    super();
    this.core = new LofiCore(sampleRate);
    this.port.onmessage = (e) => { this.core.bits = e.data.bits || 0; this.core.rate = e.data.rate || 0; };
  }

  process(inputs, outputs) {
    const out = outputs[0];
    const input = inputs[0];
    if (!input?.length) { for (const ch of out) ch.fill(0); return true; }
    this.core.process(input, out);
    return true;
  }
}
registerProcessor('lofi', Lofi);
