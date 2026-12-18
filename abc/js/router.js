import {languageManager as language} from './language.js';
import {storageManager as storage} from './storage.js';

const MODES = [
  ['learn','learn','Learn the Alphabet'], ['find-letter','find','Find the Letter'],
  ['match-letters','match-letters','Match the Letters'], ['listen','listen','Listen and Choose'],
  ['alphabet-order','alphabet-order','Alphabet Order'], ['trace','trace','Trace the Letter'],
  ['match-picture','match-picture','Match the Picture'], ['achievements','achievements','My Achievements']
];
const routes = new Set(['home', 'language', 'settings', ...MODES.map(m => m[0])]);
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function button(text, action, className = 'btn btn-outline') {
  const b = element('button', text, className);
  b.type = 'button';
  b.addEventListener('click', action);
  return b;
}
function label(key, fallback) {
  const value = language.getUIStrings()[key];
  return typeof value === 'string' ? value : fallback;
}
function picture(letter, className = 'vocabulary-picture') {
  const img = element('img', undefined, className);
  img.src = './assets/illustrations/' + encodeURIComponent(letter.illustrationId) + '.webp';
  img.alt = ''; // the adjacent vocabulary word supplies the accessible name
  img.width = 256;
  img.height = 256;
  img.decoding = 'async';
  return img;
}
function letterPair(letter) {
  return letter.uppercase && letter.lowercase ? letter.uppercase + ' ' + letter.lowercase : letter.letterName;
}
export function applyPreferences() {
  const p = storage.getPreferences();
  document.documentElement.classList.toggle('high-contrast', p.highContrast);
  document.documentElement.classList.toggle('reduced-motion', p.reducedMotion);
}
export class Router {
  constructor(container) { this.container = container; this.currentRoute = null; }
  init() {
    window.addEventListener('hashchange', () => this.renderLocation(true));
    // Hash routing handles Back, Forward and direct links without pushing new history on render.
    this.renderLocation(false);
    return this;
  }
  navigateTo(route) {
    const next = routes.has(route) ? route : 'home';
    if (location.hash === '#' + next) this.renderLocation(true);
    else location.hash = next;
  }
  renderLocation(focus) {
    const hash = location.hash.slice(1);
    const route = routes.has(hash) ? hash : 'home';
    if (hash !== route) history.replaceState(null, '', '#' + route);
    this.currentRoute = route;
    this.container.replaceChildren();
    if (route === 'home') this.loadHome();
    else if (route === 'language') this.loadLanguage();
    else if (route === 'settings') this.loadSettings();
    else if (route === 'learn') this.loadLearn();
    else this.loadUnavailable(route);
    if (focus) this.container.querySelector('h2')?.focus();
  }
  panel(title) {
    const card = element('section', undefined, 'card');
    const heading = element('h2', title);
    heading.tabIndex = -1;
    card.append(heading);
    this.container.append(card);
    return card;
  }
  back(card) { card.append(button('Back to Home', () => this.navigateTo('home'))); }
  loadHome() {
    const card = this.panel('Let’s learn our ABCs!');
    card.className = 'card home-card';
    const hero = element('div', undefined, 'home-hero');
    const intro = element('div', undefined, 'hero-intro');
    intro.append(
      element('p', 'Discover letters, pictures and words from A to Z.'),
      button(label('learn','Learn the Alphabet'), () => this.navigateTo('learn'), 'btn btn-primary start-button')
    );
    const sample = language.getAlphabet()[0];
    if (sample) {
      const preview = button('', () => this.navigateTo('learn'), 'hero-example');
      preview.setAttribute('aria-label', 'Explore ' + letterPair(sample) + ': ' + sample.exampleWord);
      preview.append(element('strong', letterPair(sample), 'hero-letters'), picture(sample, 'hero-picture'), element('span', sample.exampleWord, 'hero-word'));
      hero.append(intro, preview);
    } else hero.append(intro);
    card.append(hero);
    const tools = element('div', undefined, 'home-tools');
    tools.append(
      button(label('language','Language') + ': ' + language.getLanguageName(language.getCurrentLanguage()), () => this.navigateTo('language'), 'btn btn-outline'),
      button(label('settings','Settings'), () => this.navigateTo('settings'), 'btn btn-outline')
    );
    card.append(tools, element('h3', 'More activities'));
    const menu = element('div', undefined, 'grid grid-3 menu');
    for (const [route,key,fallback] of MODES) {
      if (route === 'learn') continue;
      const b = element('button', label(key,fallback), 'btn btn-unavailable');
      b.type = 'button';
      b.disabled = true;
      b.append(element('span', 'Coming later', 'availability'));
      menu.append(b);
    }
    card.append(menu);
  }
  loadLearn() {
    const card = this.panel(label('learn','Learn the Alphabet'));
    card.className = 'card learn-card';
    const alphabet = language.getAlphabet();
    if (!alphabet.length) {
      card.append(element('p','No alphabet available.'));
      this.back(card);
      return;
    }
    let index = 0;
    const study = element('section', undefined, 'study-card');
    study.setAttribute('aria-label', 'Letter of the alphabet');
    const content = element('div', undefined, 'study-content');
    const position = element('span', undefined, 'letter-position');
    position.setAttribute('aria-live','polite');
    const prev = button('← Previous', () => select(index - 1), 'btn btn-outline');
    const next = button('Next →', () => select(index + 1), 'btn btn-primary');
    const navigation = element('div', undefined, 'study-nav');
    navigation.append(prev, position, next);
    study.append(content, navigation);
    const letters = element('ul', undefined, 'alphabet-grid');
    const choices = [];
    for (const [i, letter] of alphabet.entries()) {
      const item = element('li', undefined, 'letter-card');
      const choice = button('', () => select(i, true), 'letter-choice');
      choice.setAttribute('aria-label', letterPair(letter) + ', ' + letter.exampleWord);
      const img = picture(letter);
      img.loading = 'lazy';
      choice.append(element('strong', letterPair(letter), 'letter-pair'), img, element('span', letter.exampleWord, 'vocabulary-word'));
      item.append(choice);
      letters.append(item);
      choices.push(choice);
    }
    function select(i, moveFocus = false) {
      index = Math.min(alphabet.length - 1, Math.max(0, i));
      const letter = alphabet[index];
      const word = element('div', undefined, 'study-letter');
      word.append(element('strong', letterPair(letter), 'study-pair'), element('span', letter.exampleWord, 'study-word'));
      const large = picture(letter, 'study-picture');
      content.replaceChildren(word, large);
      position.textContent = letter.exampleWord + ' · ' + (index + 1) + ' / ' + alphabet.length;
      prev.disabled = index === 0;
      next.disabled = index === alphabet.length - 1;
      choices.forEach((choice,n) => choice.setAttribute('aria-pressed', String(n === index)));
      if (moveFocus) {
        study.tabIndex = -1;
        study.focus();
        if (typeof study.scrollIntoView === 'function') study.scrollIntoView({block:'nearest'});
      }
    }
    study.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); select(index - 1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); select(index + 1); }
    });
    select(0);
    card.append(study, element('h3', 'Choose a letter'), letters);
    this.back(card);
  }
  languageSelect() {
    const select = element('select');
    select.id = 'language-select';
    for (const key of language.getSupportedLanguages()) {
      const option = element('option', language.getLanguageName(key));
      option.value = key;
      select.append(option);
    }
    select.value = language.getCurrentLanguage();
    return select;
  }
  field(card, title, input) {
    const wrapper = element('div', undefined, 'form-group');
    const caption = element('label', title);
    caption.htmlFor = input.id;
    wrapper.append(caption, input);
    card.append(wrapper);
  }
  status(card) {
    const node = element('p', storage.warning, 'status');
    node.setAttribute('role','status');
    card.append(node);
    return node;
  }
  save(patch, status) {
    const ok = storage.setPreferences(patch);
    applyPreferences();
    status.textContent = ok ? 'Preferences saved on this device.' : storage.warning || 'Changes are temporary.';
  }
  loadLanguage() {
    const card = this.panel('Select Language');
    const select = this.languageSelect();
    this.field(card, 'Available language', select);
    card.append(element('p', 'English is the first available language. More languages will be added after testing.'));
    const status = this.status(card);
    select.addEventListener('change', () => {
      if (language.setLanguage(select.value)) this.save({language: select.value}, status);
    });
    this.back(card);
  }
  loadSettings() {
    const card = this.panel(label('settings','Settings'));
    const p = storage.getPreferences();
    const select = this.languageSelect();
    this.field(card, label('language','Language'), select);
    const difficulty = element('select');
    difficulty.id = 'difficulty-select';
    for (const [value,key,text] of [[1,'beginner','Beginner (ages 3–4)'],[2,'explorer','Explorer (ages 4–5)'],[3,'adventurer','Adventurer (ages 5–7)']]) {
      const option = element('option', label(key,text)); option.value = String(value); difficulty.append(option);
    }
    difficulty.value = String(p.difficulty);
    this.field(card, label('difficulty','Difficulty'), difficulty);
    card.append(element('p', 'Difficulty and audio preferences are saved for future activities. Audio is not implemented yet.', 'muted'));
    const controls = [
      ['speech-toggle','speechEnabled','speech','Speech'],
      ['sound-effects-toggle','soundEffectsEnabled','sound-effects','Sound effects'],
      ['music-toggle','musicEnabled','music','Music'],
      ['high-contrast-toggle','highContrast','high-contrast','High contrast'],
      ['reduced-motion-toggle','reducedMotion','reduced-motion','Reduced motion']
    ];
    const toggles = [];
    for (const [id,key,translation,text] of controls) {
      const input = element('input'); input.id = id; input.type = 'checkbox'; input.checked = p[key];
      const caption = element('label', label(translation,text), 'toggle');
      caption.prepend(input);
      card.append(caption);
      toggles.push([input,key]);
    }
    const rate = element('input');
    rate.id = 'speech-rate'; rate.type = 'number'; rate.min = '0.5'; rate.max = '1.2'; rate.step = '0.1'; rate.value = String(p.speechRate);
    this.field(card, 'Speech rate (0.5–1.2)', rate);
    const status = this.status(card);
    select.addEventListener('change', () => {
      if (language.setLanguage(select.value)) this.save({language: select.value}, status);
    });
    difficulty.addEventListener('change', () => this.save({difficulty: Number(difficulty.value)}, status));
    for (const [input,key] of toggles) input.addEventListener('change', () => this.save({[key]:input.checked}, status));
    rate.addEventListener('change', () => {
      if (rate.value === '' || !rate.checkValidity()) { rate.value = String(storage.getPreferences().speechRate); status.textContent = 'Choose a valid speech rate.'; return; }
      this.save({speechRate: Number(rate.value)}, status);
    });
    const heading = element('h3','Device progress');
    card.append(heading, element('p','All preferences and progress stay on this device. No account is needed.'));
    const actions = element('div',undefined,'actions');
    actions.append(button('Export progress', () => {
      const url = URL.createObjectURL(new Blob([storage.exportProgress()], {type:'application/json'}));
      const a = element('a'); a.href = url; a.download = 'abc-learning-progress.json';
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = 'Download requested.';
    }));
    const file = element('input');
    file.type = 'file'; file.accept = '.json,application/json'; file.id = 'progress-import'; file.hidden = true;
    actions.append(button('Import progress', () => file.click()), file);
    file.addEventListener('change', async () => {
      const chosen = file.files?.[0]; file.value = '';
      if (!chosen) return;
      if (chosen.size > 1024 * 1024) { status.textContent = 'Backup is too large (maximum 1 MB).'; return; }
      if (!window.confirm('Replace this game’s saved preferences and progress with the selected backup?')) return;
      try {
        if (!storage.importProgress(await chosen.text())) { status.textContent = 'Invalid backup or unable to save. Existing progress was kept.'; return; }
        const preferred = storage.getPreferences().language;
        if (!language.setLanguage(preferred)) {
          language.setLanguage('en'); storage.setPreferences({language:'en'});
        }
        applyPreferences();
        this.renderLocation(true);
        this.container.querySelector('[role="status"]').textContent = 'Backup imported.';
      } catch { status.textContent = 'Could not read the backup.'; }
    });
    actions.append(button('Reset progress', () => {
      if (!window.confirm('Reset ABC learning progress and achievements? Preferences and other games will be kept.')) return;
      status.textContent = storage.resetProgress() ? 'ABC progress reset. Preferences kept.' : 'Unable to reset saved progress.';
    }));
    card.append(actions);
    this.back(card);
  }
  loadUnavailable(route) {
    const [,key,text] = MODES.find(mode => mode[0] === route);
    const card = this.panel(label(key,text));
    card.append(element('p','This activity is not available in the foundation preview.'));
    this.back(card);
  }
}
export let router;
export function initializeRouter() {
  if (!router) router = new Router(document.getElementById('app-container')).init();
  return router;
}
