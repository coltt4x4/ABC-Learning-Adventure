// Load real language data; only successfully validated packaged languages are selectable.
const PACKS = { en: new URL('../languages/en.json', import.meta.url) };
export class LanguageManager {
  constructor() { this.currentLanguage = 'en'; this.languageData = new Map(); }
  async loadLanguageData(languageCode) {
    if (!Object.hasOwn(PACKS, languageCode)) throw new Error('Unsupported language');
    if (this.languageData.has(languageCode)) return this.languageData.get(languageCode);
    const response = await fetch(PACKS[languageCode]);
    if (!response.ok) throw new Error('Language data could not be loaded');
    const data = await response.json();
    if (data.schemaVersion !== 1 || data.code !== languageCode || typeof data.name !== 'string'
      || typeof data.nativeName !== 'string' || typeof data.locale !== 'string'
      || !['ltr','rtl'].includes(data.direction) || typeof data.hasLetterCase !== 'boolean'
      || !Array.isArray(data.alphabet) || !data.alphabet.length || !data.ui || typeof data.ui !== 'object'
      || data.alphabet.some(letter => !letter || typeof letter.id !== 'string' || typeof letter.letterName !== 'string'
        || typeof letter.exampleWord !== 'string' || typeof letter.illustrationId !== 'string'
        || (data.hasLetterCase && (typeof letter.uppercase !== 'string' || typeof letter.lowercase !== 'string')))
      || new Set(data.alphabet.map(letter => letter.id)).size !== data.alphabet.length
      || (languageCode === 'en' && data.alphabet.map(letter => letter.uppercase).join('') !== 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')) {
      throw new Error('Invalid language data');
    }
    this.languageData.set(languageCode, data);
    return data;
  }
  async init(preferred = 'en') {
    // English is mandatory; a missing optional pack never prevents the app from working.
    await this.loadLanguageData('en');
    await Promise.allSettled(Object.keys(PACKS).filter(key => key !== 'en').map(key => this.loadLanguageData(key)));
    this.setLanguage(this.languageData.has(preferred) ? preferred : 'en');
    return this;
  }
  setLanguage(languageCode) {
    if (!this.languageData.has(languageCode)) return false;
    this.currentLanguage = languageCode;
    const data = this.languageData.get(languageCode);
    document.documentElement.lang = data.code;
    document.documentElement.dir = data.direction;
    return true;
  }
  getAlphabet(languageCode = this.currentLanguage) { return this.languageData.get(languageCode)?.alphabet || []; }
  getVocabulary(languageCode = this.currentLanguage) { return this.languageData.get(languageCode)?.vocabulary || {}; }
  getUIStrings(languageCode = this.currentLanguage) { return this.languageData.get(languageCode)?.ui || {}; }
  getLocale(languageCode = this.currentLanguage) { return this.languageData.get(languageCode)?.locale || ''; }
  getCurrentLanguage() { return this.currentLanguage; }
  getSupportedLanguages() { return [...this.languageData.keys()]; }
  getLanguageName(languageCode) { return this.languageData.get(languageCode)?.nativeName || languageCode; }
}
export const languageManager = new LanguageManager();
export function initializeLanguage(preferred) { return languageManager.init(preferred); }
