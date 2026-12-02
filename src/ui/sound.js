/**
 * NM-79 Retro Calculator: key sound.
 *
 * Short mechanical sounds made with the Web Audio API: a key click (a burst of filtered noise for
 * the key cap and a low thump for the switch) and the buzz of the tape printer. No audio files are
 * loaded.
 */

let context;
let noise;

/** Creates the audio context and a 40 ms noise buffer on the first click. */
function setup() {
  context = new AudioContext();
  const length = Math.floor(context.sampleRate * 0.04);
  noise = context.createBuffer(1, length, context.sampleRate);
  const data = noise.getChannelData(0);
  for (let index = 0; index < length; index += 1)
    data[index] = (Math.random() * 2 - 1) * (1 - index / length) ** 3;
}

/**
 * Plays one key click. `heavy` gives the bigger keys (=, AC) a deeper sound.
 * @param {{ heavy?: boolean }} [options]
 */
export function playClick({ heavy = false } = {}) {
  if (typeof AudioContext === "undefined") return;
  if (!context) setup();
  if (context.state === "suspended") context.resume();
  const now = context.currentTime;

  const cap = context.createBufferSource();
  cap.buffer = noise;
  const filter = context.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = heavy ? 1500 : 2600;
  filter.Q.value = 0.9;
  const capGain = context.createGain();
  capGain.gain.value = 0.55;
  cap.connect(filter).connect(capGain).connect(context.destination);
  cap.start(now);

  const thump = context.createOscillator();
  thump.type = "sine";
  thump.frequency.setValueAtTime(heavy ? 130 : 180, now);
  thump.frequency.exponentialRampToValueAtTime(60, now + 0.05);
  const thumpGain = context.createGain();
  thumpGain.gain.setValueAtTime(0.18, now);
  thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  thump.connect(thumpGain).connect(context.destination);
  thump.start(now);
  thump.stop(now + 0.07);
}

/** The tape printer's short buzz, played when a result prints. */
export function playPrint() {
  if (typeof AudioContext === "undefined") return;
  if (!context) setup();
  const now = context.currentTime;
  const motor = context.createOscillator();
  motor.type = "sawtooth";
  motor.frequency.setValueAtTime(95, now);
  // Two short pulses, like a print head stepping twice
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, now);
  for (const start of [0, 0.09]) {
    gain.gain.linearRampToValueAtTime(0.05, now + start + 0.01);
    gain.gain.linearRampToValueAtTime(0, now + start + 0.07);
  }
  const filter = context.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  motor.connect(filter).connect(gain).connect(context.destination);
  motor.start(now);
  motor.stop(now + 0.18);
}
