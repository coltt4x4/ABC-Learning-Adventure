import {ENGLISH_AUDIO} from './en-pronunciation.js';

// Prefer a local matching-language device voice. The bundled US English clips
// ensure pronunciation is available even when the device has no speech voices.
export function localVoice(synth, locale) {
  if (!locale || typeof synth?.getVoices !== 'function') return null;
  try {
    const target = locale.toLowerCase().replaceAll('_','-');
    const base = target.split('-')[0];
    const voices = synth.getVoices().filter(v =>
      v.localService === true && typeof v.lang === 'string' &&
      v.lang.toLowerCase().replaceAll('_','-').split('-')[0] === base);
    return voices.find(v => v.lang.toLowerCase().replaceAll('_','-') === target && v.default)
      || voices.find(v => v.lang.toLowerCase().replaceAll('_','-') === target)
      || voices.find(v => v.default) || voices[0] || null;
  } catch { return null; }
}

export class Pronunciation {
  constructor({
    synth = globalThis.speechSynthesis,
    Utterance = globalThis.SpeechSynthesisUtterance,
    Audio = globalThis.Audio
  } = {}) {
    this.synth = synth;
    this.Utterance = Utterance;
    this.Audio = Audio;
    this.generation = 0;
    this.activeAudio = null;
    this.activeUtterance = null;
    this.timer = null;
    this.nativeFailed = false;
  }
  cancel() {
    this.generation++;
    clearTimeout(this.timer);
    this.timer = null;
    if (this.activeUtterance) {
      this.activeUtterance = null;
      try { this.synth.cancel(); } catch { /* speech is optional */ }
    }
    if (this.activeAudio) {
      const audio = this.activeAudio; this.activeAudio = null;
      try { audio.pause(); audio.currentTime = 0; } catch { /* already stopped */ }
    }
  }
  play(letter, kind, locale, preferences, notify = () => {}) {
    this.cancel();
    const generation = this.generation;
    const current = () => generation === this.generation;
    const report = message => { if (current()) notify(message); };
    if (!preferences.speechEnabled) {
      report('Speech is turned off. Enable it in Settings.');
      return false;
    }
    if (!['letter', 'word'].includes(kind)) return false;
    const text = kind === 'letter' ? (letter.spokenName || letter.letterName) : letter.exampleWord;
    if (!text) return false;
    const rate = Math.max(.5, Math.min(1.2, Number(preferences.speechRate) || .8));
    const voice = this.nativeFailed ? null : localVoice(this.synth, locale);
    const fallback = () => {
      if (!current()) return false;
      const clip = locale?.toLowerCase().split('-')[0] === 'en' &&
        Object.hasOwn(ENGLISH_AUDIO, letter.id) && ENGLISH_AUDIO[letter.id][kind];
      if (!clip || !this.Audio) {
        report('Pronunciation is unavailable on this device.');
        return false;
      }
      try {
        const audio = new this.Audio('data:audio/mpeg;base64,' + clip);
        this.activeAudio = audio;
        audio.playbackRate = rate;
        if ('preservesPitch' in audio) audio.preservesPitch = true;
        audio.onended = () => { if (current()) { this.activeAudio = null; report(''); } };
        audio.onerror = () => report('Unable to play pronunciation. Check your browser audio and try again.');
        report('Playing pronunciation…');
        Promise.resolve(audio.play()).catch(() => report('Unable to play pronunciation. Tap again to retry.'));
        return true;
      } catch {
        report('Unable to play pronunciation. Check your browser audio and try again.');
        return false;
      }
    };
    if (voice && this.Utterance && typeof this.synth?.speak === 'function') {
      let failed = false;
      const fail = () => {
        if (!current() || failed) return;
        failed = true;
        this.nativeFailed = true;
        clearTimeout(this.timer); this.timer = null;
        this.activeUtterance = null;
        try { this.synth.cancel(); } catch { /* fall back to the bundled clip */ }
        fallback();
      };
      try {
        const utterance = new this.Utterance(text);
        this.activeUtterance = utterance;
        utterance.voice = voice;
        utterance.lang = voice.lang;
        utterance.rate = rate;
        utterance.onstart = () => {
          if (!current() || failed) return;
          clearTimeout(this.timer); this.timer = null;
          report('Playing pronunciation…');
        };
        utterance.onend = () => {
          if (!current() || failed) return;
          clearTimeout(this.timer); this.timer = null;
          this.activeUtterance = null;
          report('');
        };
        utterance.onerror = fail;
        report('Playing pronunciation…');
        // Some browser voices never start despite being listed as available.
        this.timer = setTimeout(fail, 2000);
        this.synth.speak(utterance);
        return true;
      } catch { fail(); return true; }
    }
    return fallback();
  }
}
