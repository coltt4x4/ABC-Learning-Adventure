// Language management system for ABC Learning Adventure
import { getLanguageData } from '../languages/en.json';

class LanguageManager {
    constructor() {
        this.currentLanguage = 'en';
        this.languageData = new Map();
        this.init();
    }

    init() {
        // Load default English language data
        this.loadLanguageData('en');
    }

    async loadLanguageData(languageCode) {
        try {
            // In a real implementation, we would fetch the language file
            // For now, we'll use the imported data
            const languageData = await this.getLanguageData(languageCode);
            
            this.languageData.set(languageCode, languageData);
            this.currentLanguage = languageCode;
            
            // Update UI with current language
            this.updateUI();
            
            return languageData;
        } catch (error) {
            console.error(`Failed to load language data for ${languageCode}:`, error);
            return null;
        }
    }

    async getLanguageData(languageCode) {
        // In a real implementation, this would fetch from a JSON file
        // For this example, we'll return default data
        switch(languageCode) {
            case 'en':
                return await import('../languages/en.json').then(module => module.default);
            case 'es':
                return await import('../languages/es.json').then(module => module.default);
            case 'fr':
                return await import('../languages/fr.json').then(module => module.default);
            case 'de':
                return await import('../languages/de.json').then(module => module.default);
            case 'it':
                return await import('../languages/it.json').then(module => module.default);
            case 'pt':
                return await import('../languages/pt.json').then(module => module.default);
            default:
                return await import('../languages/en.json').then(module => module.default);
        }
    }

    updateUI() {
        // Update UI elements with current language data
        // This would be implemented in a real application
        console.log(`UI updated for language: ${this.currentLanguage}`);
    }

    getAlphabet(languageCode = this.currentLanguage) {
        const data = this.languageData.get(languageCode);
        return data ? data.alphabet : [];
    }

    getVocabulary(languageCode = this.currentLanguage) {
        const data = this.languageData.get(languageCode);
        return data ? data.vocabulary : {};
    }

    getUIStrings(languageCode = this.currentLanguage) {
        const data = this.languageData.get(languageCode);
        return data ? data.ui : {};
    }

    setLanguage(languageCode) {
        if (this.languageData.has(languageCode)) {
            this.currentLanguage = languageCode;
            this.updateUI();
            return true;
        } else {
            console.warn(`Language ${languageCode} not supported`);
            return false;
        }
    }

    getCurrentLanguage() {
        return this.currentLanguage;
    }

    getSupportedLanguages() {
        return ['en', 'es', 'fr', 'de', 'it', 'pt'];
    }
}

// Export for module usage
const languageManager = new LanguageManager();

// Export for testing
export { languageManager };

// Initialize language manager on module load
export function initializeLanguage() {
    // This function is called by app.js
    return languageManager;
}
