// Gobble Run — every sound is synthesized with WebAudio, so the game ships
// no audio files at all. The context is created on the first user gesture
// (browsers demand that); screenshot staging never creates one.
'use strict';

function createGobbleAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensureContext() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(context.destination);
    } catch (error) {
      context = null;
    }
    return context;
  }

  function unlock() {
    const ctx = ensureContext();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  function tone(startFrequency, endFrequency, seconds, type, volume, delay) {
    const ctx = ensureContext();
    if (!ctx || muted) return;
    const when = ctx.currentTime + (delay || 0);
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(startFrequency, when);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), when + seconds);
    gain.gain.setValueAtTime(volume || 0.2, when);
    gain.gain.exponentialRampToValueAtTime(0.001, when + seconds);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(when);
    oscillator.stop(when + seconds + 0.02);
  }

  function noise(seconds, volume, delay, lowpass) {
    const ctx = ensureContext();
    if (!ctx || muted) return;
    const when = ctx.currentTime + (delay || 0);
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume || 0.2, when);
    gain.gain.exponentialRampToValueAtTime(0.001, when + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(when);
  }

  // The turkey's gobble: four quick descending clucks.
  function gobble() {
    tone(520, 300, 0.09, 'square', 0.12, 0);
    tone(470, 280, 0.09, 'square', 0.12, 0.1);
    tone(430, 250, 0.09, 'square', 0.12, 0.2);
    tone(600, 240, 0.16, 'square', 0.14, 0.3);
  }

  function jump() {
    tone(280, 720, 0.16, 'sine', 0.18, 0);
  }

  function slide() {
    noise(0.18, 0.12, 0, 900);
  }

  function corn() {
    tone(880, 880, 0.07, 'triangle', 0.16, 0);
    tone(1320, 1320, 0.1, 'triangle', 0.16, 0.07);
  }

  function feather() {
    tone(660, 660, 0.08, 'triangle', 0.16, 0);
    tone(880, 880, 0.08, 'triangle', 0.16, 0.08);
    tone(1320, 1320, 0.14, 'triangle', 0.16, 0.16);
  }

  function hit() {
    noise(0.25, 0.3, 0, 500);
    tone(160, 60, 0.3, 'sawtooth', 0.22, 0);
  }

  function farmerYell() {
    tone(300, 520, 0.12, 'sawtooth', 0.14, 0);
    tone(260, 420, 0.14, 'sawtooth', 0.14, 0.12);
  }

  function throwKnife() {
    noise(0.22, 0.14, 0, 2400);
  }

  function win() {
    const notes = [523, 659, 784, 1047, 1319];
    for (let i = 0; i < notes.length; i += 1) tone(notes[i], notes[i], 0.18, 'triangle', 0.18, i * 0.11);
  }

  function lose() {
    const notes = [392, 330, 262, 196];
    for (let i = 0; i < notes.length; i += 1) tone(notes[i], notes[i] * 0.94, 0.24, 'sawtooth', 0.14, i * 0.16);
  }

  function click() {
    tone(700, 500, 0.06, 'sine', 0.12, 0);
  }

  function setMuted(value) {
    muted = value;
    if (master) master.gain.value = muted ? 0 : 0.5;
  }

  function isMuted() {
    return muted;
  }

  return {
    unlock, gobble, jump, slide, corn, feather, hit, farmerYell,
    throwKnife, win, lose, click, setMuted, isMuted,
  };
}
