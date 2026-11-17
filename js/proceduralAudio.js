export class ProceduralAudio {
  constructor(ctx) {
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 1.0;
    this.master.connect(ctx.destination);
  }

  _noise(duration) {
    const len = Math.floor(this.ctx.sampleRate * duration);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  _brownNoise(duration) {
    const len = Math.floor(this.ctx.sampleRate * duration);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
    return buf;
  }

  _env(node, attack, decay, peak, sustain) {
    const t = this.ctx.currentTime;
    node.gain.cancelScheduledValues(t);
    node.gain.setValueAtTime(0.0001, t);
    node.gain.exponentialRampToValueAtTime(peak, t + attack);
    node.gain.exponentialRampToValueAtTime(
      sustain !== undefined ? sustain : 0.0001,
      t + attack + decay,
    );
  }

  makeStep(run) {
    const dur = run ? 0.09 : 0.13;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noise(dur);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = run ? 420 : 320;
    filter.Q.value = 1.8;
    const gain = this.ctx.createGain();
    this._env(gain, 0.008, dur - 0.01, run ? 0.22 : 0.16);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();
    src.stop(this.ctx.currentTime + dur + 0.02);
  }

  makeFlaskDrink() {
    const dur = 1.2;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noise(dur);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 600;
    filter.Q.value = 0.6;
    const gain = this.ctx.createGain();
    const t = this.ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.12, t + 0.2);
    gain.gain.linearRampToValueAtTime(0.1, t + 0.6);
    gain.gain.linearRampToValueAtTime(0.14, t + 0.85);
    gain.gain.linearRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();
    src.stop(t + dur + 0.05);
  }

  makePipePuff() {
    const dur = 0.6;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noise(dur);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 800;
    filter.Q.value = 0.4;
    const gain = this.ctx.createGain();
    const t = this.ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.15, t + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();
    src.stop(t + dur + 0.05);
  }

  makePipeCough() {
    const src = this.ctx.createBufferSource();
    src.buffer = this._noise(0.35);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1500;
    filter.Q.value = 2.5;
    const gain = this.ctx.createGain();
    const t = this.ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.35, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    const src2 = this.ctx.createBufferSource();
    src2.buffer = this._noise(0.2);
    const filter2 = this.ctx.createBiquadFilter();
    filter2.type = 'bandpass';
    filter2.frequency.value = 280;
    filter2.Q.value = 3;
    const gain2 = this.ctx.createGain();
    gain2.gain.setValueAtTime(0.0001, t + 0.12);
    gain2.gain.linearRampToValueAtTime(0.25, t + 0.16);
    gain2.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src2.connect(filter2);
    filter2.connect(gain2);
    gain2.connect(this.master);
    src.start();
    src.stop(t + 0.4);
    src2.start(t + 0.1);
    src2.stop(t + 0.4);
  }

  makeMatchLight() {
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noise(0.08);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2000;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.25, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();
    src.stop(t + 0.1);

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(3200, t + 0.02);
    osc.frequency.exponentialRampToValueAtTime(1800, t + 0.15);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.0001, t + 0.02);
    og.gain.linearRampToValueAtTime(0.06, t + 0.04);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    osc.connect(og);
    og.connect(this.master);
    osc.start(t + 0.02);
    osc.stop(t + 0.22);
  }

  makeDoorOpen() {
    const t = this.ctx.currentTime;
    const dur = 1.4;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noise(dur);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(220, t);
    filter.frequency.linearRampToValueAtTime(140, t + dur);
    filter.Q.value = 4;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.18, t + 0.1);
    gain.gain.linearRampToValueAtTime(0.14, t + 0.9);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();
    src.stop(t + dur + 0.05);

    const thud = this.ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(80, t);
    thud.frequency.exponentialRampToValueAtTime(45, t + 0.25);
    const tg = this.ctx.createGain();
    tg.gain.setValueAtTime(0.0001, t);
    tg.gain.linearRampToValueAtTime(0.12, t + 0.02);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    thud.connect(tg);
    tg.connect(this.master);
    thud.start(t);
    thud.stop(t + 0.32);
  }

  makeDoorClose() {
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noise(0.3);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 180;
    filter.Q.value = 3;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.28, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();
    src.stop(t + 0.3);

    const thud = this.ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(90, t);
    thud.frequency.exponentialRampToValueAtTime(40, t + 0.2);
    const tg = this.ctx.createGain();
    tg.gain.setValueAtTime(0.0001, t);
    tg.gain.linearRampToValueAtTime(0.18, t + 0.01);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    thud.connect(tg);
    tg.connect(this.master);
    thud.start(t);
    thud.stop(t + 0.27);
  }

  makeAlleyAmbient() {
    const master = this.ctx.createGain();
    master.gain.value = 0.16;
    master.connect(this.master);

    const wind = this.ctx.createBufferSource();
    wind.buffer = this._brownNoise(6);
    wind.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 320;
    windFilter.Q.value = 0.4;
    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.9;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.35;
    lfo.connect(lfoGain);
    lfoGain.connect(windGain.gain);
    wind.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    wind.start();
    lfo.start();

    return { nodes: [wind, lfo], master };
  }

  makeVillageAmbient() {
    const master = this.ctx.createGain();
    master.gain.value = 0.14;
    master.connect(this.master);

    const wind = this.ctx.createBufferSource();
    wind.buffer = this._brownNoise(8);
    wind.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 240;
    windFilter.Q.value = 0.4;
    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.8;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.05;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.4;
    lfo.connect(lfoGain);
    lfoGain.connect(windGain.gain);
    wind.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    wind.start();
    lfo.start();

    const hum = this.ctx.createOscillator();
    hum.type = 'sine';
    hum.frequency.value = 42;
    const humGain = this.ctx.createGain();
    humGain.gain.value = 0.04;
    hum.connect(humGain);
    humGain.connect(master);
    hum.start();

    return { nodes: [wind, lfo, hum], master };
  }

  makeTavernAmbient() {
    const master = this.ctx.createGain();
    master.gain.value = 0.14;
    master.connect(this.master);

    const hum = this.ctx.createOscillator();
    hum.type = 'sawtooth';
    hum.frequency.value = 55;
    const humFilter = this.ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 180;
    humFilter.Q.value = 4;
    const humGain = this.ctx.createGain();
    humGain.gain.value = 0.06;

    const humLfo = this.ctx.createOscillator();
    humLfo.frequency.value = 0.35;
    const humLfoGain = this.ctx.createGain();
    humLfoGain.gain.value = 0.025;
    humLfo.connect(humLfoGain);
    humLfoGain.connect(humGain.gain);

    hum.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(master);

    const fire = this.ctx.createBufferSource();
    fire.buffer = this._brownNoise(5);
    fire.loop = true;
    const fireFilter = this.ctx.createBiquadFilter();
    fireFilter.type = 'bandpass';
    fireFilter.frequency.value = 1400;
    fireFilter.Q.value = 1.2;
    const fireGain = this.ctx.createGain();
    fireGain.gain.value = 0.05;
    const fireLfo = this.ctx.createOscillator();
    fireLfo.frequency.value = 3.2;
    const fireLfoGain = this.ctx.createGain();
    fireLfoGain.gain.value = 0.02;
    fireLfo.connect(fireLfoGain);
    fireLfoGain.connect(fireGain.gain);
    fire.connect(fireFilter);
    fireFilter.connect(fireGain);
    fireGain.connect(master);

    hum.start();
    humLfo.start();
    fire.start();
    fireLfo.start();

    return { nodes: [hum, humLfo, fire, fireLfo], master };
  }

  makeTavernMusic() {
    const master = this.ctx.createGain();
    master.gain.value = 0.32;
    master.connect(this.master);

    const droneFilter = this.ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 380;
    droneFilter.Q.value = 3;

    const drone1 = this.ctx.createOscillator();
    drone1.type = 'sawtooth';
    drone1.frequency.value = 73.42;

    const drone2 = this.ctx.createOscillator();
    drone2.type = 'sawtooth';
    drone2.frequency.value = 110.0;

    const drone3 = this.ctx.createOscillator();
    drone3.type = 'triangle';
    drone3.frequency.value = 146.83;

    const droneGain = this.ctx.createGain();
    droneGain.gain.value = 0.055;

    const droneLfo = this.ctx.createOscillator();
    droneLfo.frequency.value = 0.09;
    const droneLfoGain = this.ctx.createGain();
    droneLfoGain.gain.value = 0.02;
    droneLfo.connect(droneLfoGain);
    droneLfoGain.connect(droneGain.gain);

    drone1.connect(droneFilter);
    drone2.connect(droneFilter);
    drone3.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(master);

    const delay = this.ctx.createDelay(2.0);
    delay.delayTime.value = 0.42;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.38;
    const reverbFilter = this.ctx.createBiquadFilter();
    reverbFilter.type = 'lowpass';
    reverbFilter.frequency.value = 2200;
    delay.connect(reverbFilter);
    reverbFilter.connect(feedback);
    feedback.connect(delay);

    const reverbOut = this.ctx.createGain();
    reverbOut.gain.value = 0.4;
    delay.connect(reverbOut);
    reverbOut.connect(master);

    const melodyGain = this.ctx.createGain();
    melodyGain.gain.value = 0.11;
    melodyGain.connect(master);
    melodyGain.connect(delay);

    const D4 = 293.66;
    const E4 = 329.63;
    const F4 = 349.23;
    const G4 = 392.0;
    const A4 = 440.0;
    const Bb4 = 466.16;
    const C5 = 523.25;
    const D5 = 587.33;

    const melody = [
      A4,
      0,
      F4,
      0,
      G4,
      0,
      E4,
      0,
      D4,
      0,
      F4,
      0,
      A4,
      0,
      G4,
      0,
      F4,
      0,
      D4,
      0,
      E4,
      0,
      F4,
      0,
      G4,
      0,
      A4,
      0,
      D4,
      0,
      0,
      0,
    ];

    const now = this.ctx.currentTime;
    const beatDur = 1.6;
    const totalBeats = melody.length;

    for (let loop = 0; loop < 12; loop++) {
      for (let i = 0; i < totalBeats; i++) {
        const note = melody[i];
        if (note === 0) continue;
        const t = now + (loop * totalBeats + i) * beatDur;

        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = note;

        const osc2 = this.ctx.createOscillator();
        osc2.type = 'sine';
        osc2.frequency.value = note * 2.005;

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.08, t + 0.12);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);

        const g2 = this.ctx.createGain();
        g2.gain.setValueAtTime(0.0001, t);
        g2.gain.linearRampToValueAtTime(0.018, t + 0.1);
        g2.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);

        osc.connect(g);
        g.connect(melodyGain);
        osc2.connect(g2);
        g2.connect(melodyGain);

        osc.start(t);
        osc.stop(t + 2.5);
        osc2.start(t);
        osc2.stop(t + 1.5);
      }
    }

    drone1.start();
    drone2.start();
    drone3.start();
    droneLfo.start();

    return { nodes: [drone1, drone2, drone3, droneLfo, delay], master };
  }

  play(key, running) {
    switch (key) {
      case 'step':
        this.makeStep(false);
        return true;
      case 'step_run':
        this.makeStep(true);
        return true;
      case 'flask_drink':
        this.makeFlaskDrink();
        return true;
      case 'pipe_puff':
        this.makePipePuff();
        return true;
      case 'pipe_cough':
        this.makePipeCough();
        return true;
      case 'match_light':
        this.makeMatchLight();
        return true;
      case 'door_open':
        this.makeDoorOpen();
        return true;
      case 'door_close':
        this.makeDoorClose();
        return true;
    }
    return false;
  }

  makeAmbient(key) {
    if (key === 'alley_ambient') return this.makeAlleyAmbient();
    if (key === 'village_ambient') return this.makeVillageAmbient();
    if (key === 'tavern_ambient') return this.makeTavernAmbient();
    return null;
  }

  makeMusic(key) {
    if (key === 'tavern_music') return this.makeTavernMusic();
    return null;
  }
}
