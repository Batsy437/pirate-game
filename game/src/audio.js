// Saltwind Corsairs — synthesized sound: no audio files, only WebAudio.
// Cannon booms are filtered noise, coins are two bright pings, the wind
// is a looped breath of noise. Everything starts after the first gesture,
// because browsers will not play sound before one.
export function createAudio() {
  let ctx = null;
  let master = null;
  let windSrc = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      startWind();
      return true;
    } catch {
      return false;
    }
  }

  // A low looped noise bed that swells with the wind strength.
  function startWind() {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    src.connect(filter).connect(gain).connect(master);
    src.start();
    windSrc = { gain, filter };
  }

  function noiseBurst(duration, filterFreq, volume) {
    if (!ctx || muted) return;
    const len = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter).connect(gain).connect(master);
    src.start();
  }

  function tone(freq, duration, volume, type = 'sine', when = 0) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    const t0 = ctx.currentTime + when;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  return {
    ensure,
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    setWind(strength) {
      if (windSrc) windSrc.gain.gain.value = 0.02 + strength * 0.06;
    },
    cannon() {
      noiseBurst(0.5, 420, 0.9);
      tone(70, 0.4, 0.5, 'sine');
    },
    enemyCannon() {
      noiseBurst(0.4, 300, 0.4);
    },
    splash() {
      noiseBurst(0.35, 900, 0.25);
    },
    hit() {
      noiseBurst(0.25, 1200, 0.5);
      tone(180, 0.15, 0.3, 'square');
    },
    // A low wooden thud for running aground or striking a rock.
    thud() {
      noiseBurst(0.3, 220, 0.7);
      tone(90, 0.3, 0.5, 'sine');
    },
    coin() {
      tone(880, 0.12, 0.25);
      tone(1318, 0.2, 0.25, 'sine', 0.09);
    },
    dock() {
      tone(523, 0.15, 0.25);
      tone(659, 0.15, 0.25, 'sine', 0.1);
      tone(784, 0.25, 0.25, 'sine', 0.2);
    },
    sink() {
      tone(220, 0.5, 0.3, 'sawtooth');
      tone(110, 0.8, 0.3, 'sawtooth', 0.2);
      noiseBurst(0.8, 500, 0.4);
    },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 0.25, 'sine', i * 0.13));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 0.25, 'triangle', i * 0.16));
    },
  };
}
