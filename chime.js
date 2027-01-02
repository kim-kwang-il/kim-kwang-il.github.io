// A short, local PCM alert. The same samples drive the media and Web Audio paths.
const rate = 16000;
function makeTone() {
  const samples = new Float32Array(rate * 2);
  for (const start of [0, 1]) {
    [660, 830, 990].forEach((hz, index) => {
      const offset = Math.round((start + index * .18) * rate);
      for (let i = 0; i < rate * .48; i++) {
        const t = i / rate;
        // Sustain each tone longer for small speakers; fade before the next pulse.
        const decay = index === 2 ? 9 : 24;
        const envelope = Math.min(1, t / .012) * Math.exp(-decay * Math.max(0, t - .075))
          * Math.min(1, (.48 - t) / .04);
        samples[offset + i] += .85 * envelope * Math.sin(2 * Math.PI * hz * t);
      }
    });
  }
  return samples;
}
function wav(samples) {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const view = new DataView(bytes.buffer);
  const label = (offset, text) => bytes.set(Array.from(text, c => c.charCodeAt(0)), offset);
  label(0, 'RIFF'); label(8, 'WAVEfmt '); label(36, 'data');
  for (const [offset, value] of [[4,bytes.length-8],[16,16],[24,rate],[28,rate*2],[40,bytes.length-44]]) {
    view.setUint32(offset, value, true);
  }
  for (const [offset, value] of [[20,1],[22,1],[32,2],[34,16]]) view.setUint16(offset, value, true);
  samples.forEach((sample, i) => view.setInt16(44 + i*2, Math.round(sample * 32767), true));
  return URL.createObjectURL(new Blob([bytes], {type:'audio/wav'}));
}

export function createChime(onBlocked) {
  let media, context, samples, source, arm, generation = 0;
  // Tiny effects share the alarm context without priming the media element.
  function effectContext(activate) {
    if (!activate) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext && (!context || context.state === 'closed')) context = new AudioContext();
      if (context && context.state !== 'running') context.resume().catch(() => {});
      return context;
    } catch { return null; }
  }
  function prepare() {
    if (!samples) samples = makeTone();
    effectContext(true);
    if (media) return;
    try {
      // Prime one media element during a tap. A separate silent clip prevents
      // a spurious completion sound even if the main thread is busy.
      const silent = wav(new Float32Array(800));
      media = new Audio(silent);
      const tone = wav(samples);
      arm = () => {
        if (!arm) return;
        arm = null;
        media.src = tone;
        media.preload = 'auto';
        URL.revokeObjectURL(silent);
      };
      media.play().then(arm, arm);
    } catch { media = null; }
  }
  function stop() {
    generation++;
    if (media) media.pause();
    if (source) { source.stop(); source = null; }
  }
  async function play() {
    stop();
    const id = generation;
    prepare();
    if (media) {
      try {
        if (arm) arm();
        media.currentTime = 0;
        await bounded(media.play());
        return;
      } catch {
        if (id !== generation) return;
        media.pause();
      }
    }
    try {
      if (!context) throw Error('No audio context');
      if (context.state !== 'running') await bounded(context.resume());
      if (id !== generation) return;
      if (context.state !== 'running') throw Error('Audio interrupted');
      const buffer = context.createBuffer(1, samples.length, rate);
      buffer.getChannelData(0).set(samples);
      source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      source.start();
    } catch {
      if (id === generation) onBlocked();
    }
  }
  // Two brief impacts of a spring-loaded switch, independent of the alarm source.
  let keyBuffer;
  function keyClick() {
    prepare();
    if(!context)return;
    try {
      if(!keyBuffer){
        keyBuffer=context.createBuffer(1,Math.ceil(rate*.052),rate);
        const data=keyBuffer.getChannelData(0);
        for(const [offset,hz,gain] of [[0,470,.19],[.019,810,.095]]){
          for(let i=0;i<rate*.03;i++){
            const t=i/rate,noise=(Math.random()-.5)*Math.exp(-980*t);
            data[Math.round(offset*rate)+i]+=gain*(noise+Math.sin(2*Math.PI*hz*t)*Math.exp(-215*t));
          }
        }
      }
      const key=context.createBufferSource();
      key.buffer=keyBuffer;
      key.connect(context.destination);
      key.start();
    } catch {} // A blocked click must never block starting the timer.
  }
  return {prepare, play, stop, keyClick, effectContext};
}

// A suspended browser can leave play() or resume() pending indefinitely.
async function bounded(promise) {
  let timer;
  try {
    return await Promise.race([promise, new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error('Audio unavailable')), 900);
    })]);
  } finally { clearTimeout(timer); }
}
