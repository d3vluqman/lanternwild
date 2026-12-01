// Every sound is synthesised with Web Audio, so the game ships no sound
// files: axe chops, stone clinks, pickups, hits, wolf howls, the crackle of
// the fire and a low wind that rises with the weather.

export function createAudio() {
  let context = null;
  let wind = null;
  function ensure() {
    if (context) return context;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null;
    context = new Context();
    wind = startWind(context);
    return context;
  }
  function tone(frequency, duration, type, volume, slide = 0) {
    const audio = ensure();
    if (!audio) return;
    const now = audio.currentTime;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slide) {
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(30, frequency + slide),
        now + duration,
      );
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }
  function noise(duration, volume, frequency) {
    const audio = ensure();
    if (!audio) return;
    const now = audio.currentTime;
    const length = Math.floor(audio.sampleRate * duration);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) {
      data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    }
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    const gain = audio.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(audio.destination);
    source.start(now);
  }
  const sounds = {
    swing: () => noise(0.12, 0.15, 1800),
    chop: () => {
      noise(0.1, 0.5, 700);
      tone(180, 0.1, "triangle", 0.2, -60);
    },
    mine: () => tone(900, 0.12, "square", 0.08, -300),
    pick: () => tone(660, 0.08, "sine", 0.15, 200),
    pickup: () => tone(520, 0.14, "sine", 0.18, 380),
    hit: () => {
      noise(0.12, 0.4, 400);
      tone(140, 0.15, "sawtooth", 0.12, -60);
    },
    kill: () => tone(300, 0.4, "triangle", 0.18, -200),
    hurt: () => tone(220, 0.25, "sawtooth", 0.2, -120),
    eat: () => noise(0.18, 0.3, 900),
    craft: () => {
      tone(440, 0.1, "triangle", 0.15);
      setTimeout(() => tone(660, 0.16, "triangle", 0.15), 90);
    },
    build: () => {
      noise(0.15, 0.4, 300);
      tone(120, 0.2, "triangle", 0.2, -40);
    },
    stoke: () => noise(0.35, 0.3, 1200),
    cook: () => noise(0.5, 0.25, 2400),
    deny: () => tone(160, 0.18, "square", 0.08),
    howl: () => tone(420, 1.6, "sine", 0.08, 180),
    sleep: () => tone(330, 1.2, "sine", 0.1, -100),
    death: () => tone(200, 1.4, "sawtooth", 0.15, -150),
    win: () => {
      tone(523, 0.3, "triangle", 0.15);
      setTimeout(() => tone(784, 0.5, "triangle", 0.15), 220);
    },
  };
  return {
    unlock() {
      const audio = ensure();
      if (audio && audio.state === "suspended") audio.resume();
    },
    play(name) {
      if (context && sounds[name]) sounds[name]();
    },
    setWind(level) {
      if (wind) wind.gain.value = 0.02 + level * 0.08;
    },
  };
}

function startWind(audio) {
  const length = audio.sampleRate * 2;
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let index = 0; index < length; index += 1) {
    last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
    data[index] = last * 8;
  }
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const gain = audio.createGain();
  gain.gain.value = 0.02;
  source.connect(gain).connect(audio.destination);
  source.start();
  return gain;
}
