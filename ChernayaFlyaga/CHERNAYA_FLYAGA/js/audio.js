import * as THREE from 'three';
import { ProceduralAudio } from './proceduralAudio.js';
export class AudioManager {
  constructor(camera) {
    this.camera = camera;
    this.listener = new THREE.AudioListener();
    camera.add(this.listener);
    this.ctx = this.listener.context;
    this.procedural = new ProceduralAudio(this.ctx);
    this.procedural.master.disconnect();
    this.procedural.master.connect(this.listener.getInput());
    this.buffers = {};
    this.music = null;
    this.ambients = {};
    this.pendingMusic = null;
    this.pendingAmbients = {};
    this.currentMusicKey = null;
    this.unlocked = false;
    let p = {};
    try {
      p = JSON.parse(localStorage.getItem('black_flask_audio')) || {};
    } catch {}
    const vol = (v, f) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : f);
    this.masterVolume = vol(p.master, 0.8);
    this.musicVolume = vol(p.music, 0.5);
    this.sfxVolume = vol(p.sfx, 0.7);
    this.voiceVolume = vol(p.voice, 1);
    this.listener.setMasterVolume(this.masterVolume);
    this.procedural.master.gain.value = this.sfxVolume;
  }
  async load(key, category) {
    try {
      const res = await fetch('./assets/audio/' + category + '/' + key + '.ogg');
      if (!res.ok) return false;
      const bytes = await res.arrayBuffer();
      this.buffers[key] = await this.ctx.decodeAudioData(bytes);
      return true;
    } catch {
      return false;
    }
  }
  loadAll(defs) {
    return Promise.all(defs.map((d) => this.load(d.key, d.category)));
  }
  async unlock() {
    if (this._unlocking) return this._unlocking;
    this._unlocking = (async () => {
      try {
        if (this.ctx.state === 'suspended') await this.ctx.resume();
      } catch {}
      this.unlocked = this.ctx.state === 'running';
      if (!this.unlocked) return;
      const music = this.pendingMusic;
      this.pendingMusic = null;
      if (music) this.playMusic(music);
      const amb = this.pendingAmbients;
      this.pendingAmbients = {};
      for (const key of Object.keys(amb)) this.playAmbient(key);
    })();
    try {
      await this._unlocking;
    } finally {
      this._unlocking = null;
    }
  }
  savePreferences() {
    try {
      localStorage.setItem(
        'black_flask_audio',
        JSON.stringify({
          master: this.masterVolume,
          music: this.musicVolume,
          sfx: this.sfxVolume,
          voice: this.voiceVolume,
        }),
      );
    } catch {}
  }
  setMasterVolume(v) {
    this.masterVolume = v;
    this.listener.setMasterVolume(v);
    this.savePreferences();
  }
  setCategoryVolume(cat, v) {
    if (cat === 'music') {
      this.musicVolume = v;
      this.music?.setVolume(v);
    }
    if (cat === 'sfx') {
      this.sfxVolume = v;
      this.procedural.master.gain.value = v;
    }
    if (cat === 'voice') this.voiceVolume = v;
    this.savePreferences();
  }
  playSFX(key, position) {
    if (!this.unlocked) return null;
    const buf = this.buffers[key];
    if (buf) {
      const s = new THREE.Audio(this.listener);
      s.setBuffer(buf);
      s.setVolume(this.sfxVolume);
      s.play();
      s.source.onended = () => {
        s.isPlaying = false;
        s.disconnect();
      };
      return s;
    }
    return this.procedural.play(key) ? true : null;
  }
  playMusic(key, loop = true) {
    if (this.currentMusicKey === key && this.music) return;
    this.stopMusic();
    this.currentMusicKey = key;
    if (!this.unlocked) {
      this.pendingMusic = key;
      return;
    }
    const buf = this.buffers[key];
    if (!buf) return;
    const m = new THREE.Audio(this.listener);
    m.setBuffer(buf);
    m.setLoop(loop);
    m.setVolume(this.musicVolume);
    m.play();
    this.music = m;
  }
  stopMusic() {
    this.pendingMusic = null;
    if (this.music) {
      try {
        this.music.stop();
        this.music.disconnect();
      } catch {}
      this.music = null;
    }
    this.currentMusicKey = null;
  }
  playAmbient(key) {
    if (this.ambients[key]) return;
    if (!this.unlocked) {
      this.pendingAmbients[key] = true;
      return;
    }
    const proc = this.procedural.makeAmbient(key === 'swamp_ambient' ? 'village_ambient' : key);
    if (!proc) return;
    this.ambients[key] = {
      stop: () => {
        for (const node of proc.nodes) {
          try {
            node.stop();
          } catch {}
          try {
            node.disconnect();
          } catch {}
        }
        proc.master.disconnect();
      },
    };
  }
  stopAmbient(key) {
    this.ambients[key]?.stop();
    delete this.ambients[key];
    delete this.pendingAmbients[key];
  }
  stopAllAmbients() {
    for (const key of Object.keys(this.ambients)) this.stopAmbient(key);
    this.pendingAmbients = {};
  }
}
