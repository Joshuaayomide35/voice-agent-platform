// Copies microphone samples to the chat window (runs on the audio thread).
class NickyMic extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) this.port.postMessage(ch.slice(0));
    return true;
  }
}
registerProcessor("nicky-mic", NickyMic);
