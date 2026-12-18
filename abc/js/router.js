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
    const card = this.panel('Welcome to ABC Learning Adventure');
    card.append(element('p', 'Explore the alphabet at your own pace.'));
    const menu = element('div', undefined, 'grid grid-3 menu');
    for (const [route,key,fallback] of MODES) {
      // The foundation includes an alphabet preview; game modes remain explicitly unavailable.
      if (route === 'learn') {
        menu.append(button(label(key,fallback), () => this.navigateTo(route), 'btn btn-primary'));
      } else {
        const b = element('button', label(key,fallback), 'btn btn-unavailable');
        b.type = 'button';
        b.disabled = true;
        b.append(element('span', 'Coming later', 'availability'));
        menu.append(b);
      }
    }
    menu.append(button(label('language','Language'), () => this.navigateTo('language'), 'btn btn-secondary'));
    menu.append(button(label('settings','Settings'), () => this.navigateTo('settings'), 'btn btn-secondary'));
    card.append(menu);
  }
  loadLearn() {
    const card = this.panel(label('learn','Learn the Alphabet'));
    card.append(element('p', 'English alphabet preview. Practice activities and illustrations are coming later.'));
    const letters = element('ul', undefined, 'alphabet-grid');
    for (const letter of language.getAlphabet()) {
      const item = element('li', undefined, 'letter-card');
      const pair = letter.uppercase && letter.lowercase ? letter.uppercase + ' ' + letter.lowercase : letter.letterName;
      item.append(element('strong', pair, 'letter-pair'), element('span', letter.exampleWord));
      letters.append(item);
    }
    card.append(letters);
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
