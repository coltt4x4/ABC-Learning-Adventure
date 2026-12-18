// Storage system for ABC Learning Adventure
class StorageManager {
    constructor() {
        this.storageKey = 'leo-interactive.abc.save';
        this.schemaVersion = 1;
        this.appVersion = '0.1.0';
        this.init();
    }

    init() {
        // Check if we have existing data
        this.load();
    }

    // Load data from localStorage
    load() {
        try {
            const savedData = localStorage.getItem(this.storageKey);
            if (savedData) {
                const parsedData = JSON.parse(savedData);
                // Validate schema version
                if (parsedData.schemaVersion !== this.schemaVersion) {
                    console.warn('Storage schema version mismatch. Attempting migration...');
                    return this.migrate(parsedData);
                }
                return parsedData;
            }
            return this.getDefaultData();
        } catch (error) {
            console.error('Failed to load data from localStorage:', error);
            return this.getDefaultData();
        }
    }

    // Save data to localStorage
    save(data) {
        try {
            const dataToSave = {
                ...data,
                schemaVersion: this.schemaVersion,
                appVersion: this.appVersion,
                lastUpdated: new Date().toISOString()
            };
            localStorage.setItem(this.storageKey, JSON.stringify(dataToSave));
            return true;
        } catch (error) {
            console.error('Failed to save data to localStorage:', error);
            return false;
        }
    }

    // Get default data structure
    getDefaultData() {
        return {
            schemaVersion: this.schemaVersion,
            appVersion: this.appVersion,
            preferences: {
                language: 'en',
                difficulty: 1,
                speechEnabled: true,
                soundEffectsEnabled: true,
                musicEnabled: false,
                speechRate: 0.8,
                highContrast: false,
                reducedMotion: false
            },
            progressByLanguage: {
                en: {
                    lettersEncountered: [],
                    lettersPracticed: [],
                    correctAnswers: {},
                    completedActivities: [],
                    achievements: []
                }
            },
            globalAchievements: [],
            lastUpdated: null
        };
    }

    // Migrate old schema to new schema
    migrate(oldData) {
        try {
            // For version 1 migration, we'll just create the new structure
            const newData = this.getDefaultData();
            
            // Copy preferences
            if (oldData.preferences) {
                newData.preferences = {
                    ...newData.preferences,
                    ...oldData.preferences
                };
            }
            
            // Migrate progress data
            if (oldData.progress) {
                // Create language-specific progress for default language
                newData.progressByLanguage[newData.preferences.language] = {
                    lettersEncountered: oldData.progress.lettersEncountered || [],
                    lettersPracticed: oldData.progress.lettersPracticed || [],
                    correctAnswers: oldData.progress.correctAnswers || {},
                    completedActivities: oldData.progress.completedActivities || [],
                    achievements: oldData.progress.achievements || []
                };
            }
            
            // Save migrated data
            this.save(newData);
            return newData;
        } catch (error) {
            console.error('Failed to migrate storage data:', error);
            return this.getDefaultData();
        }
    }

    // Get user preferences
    getPreferences() {
        const data = this.load();
        return data.preferences;
    }

    // Set user preferences
    setPreferences(preferences) {
        const data = this.load();
        data.preferences = { ...data.preferences, ...preferences };
        return this.save(data);
    }

    // Get progress for specific language
    getProgress(languageCode) {
        const data = this.load();
        return data.progressByLanguage[languageCode] || {};
    }

    // Set progress for specific language
    setProgress(languageCode, progress) {
        const data = this.load();
        // Ensure the language entry exists
        if (!data.progressByLanguage[languageCode]) {
            data.progressByLanguage[languageCode] = {
                lettersEncountered: [],
                lettersPracticed: [],
                correctAnswers: {},
                completedActivities: [],
                achievements: []
            };
        }
        data.progressByLanguage[languageCode] = { ...data.progressByLanguage[languageCode], ...progress };
        return this.save(data);
    }

    // Get global achievements
    getGlobalAchievements() {
        const data = this.load();
        return data.globalAchievements;
    }

    // Set global achievements
    setGlobalAchievements(achievements) {
        const data = this.load();
        data.globalAchievements = achievements;
        return this.save(data);
    }

    // Reset all progress (keep preferences)
    resetProgress() {
        const data = this.load();
        const preferences = data.preferences;
        const newData = this.getDefaultData();
        newData.preferences = preferences;
        return this.save(newData);
    }

    // Export progress as JSON
    exportProgress() {
        try {
            const data = this.load();
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            return url;
        } catch (error) {
            console.error('Failed to export progress:', error);
            return null;
        }
    }

    // Import progress from JSON
    importProgress(jsonString) {
        try {
            const data = JSON.parse(jsonString);
            // Validate imported data structure
            if (data.schemaVersion && data.appVersion) {
                this.save(data);
                return true;
            } else {
                console.warn('Imported data has invalid structure');
                return false;
            }
        } catch (error) {
            console.error('Failed to import progress:', error);
            return false;
        }
    }

    // Check if storage is available
    isStorageAvailable() {
        try {
            const testKey = '__storage_test__';
            localStorage.setItem(testKey, testKey);
            localStorage.removeItem(testKey);
            return true;
        } catch (error) {
            return false;
        }
    }
}

// Export for module usage
const storageManager = new StorageManager();

// Export for testing
export { storageManager };

// Initialize storage manager on module load
export function initializeStorage() {
    // This function is called by app.js
    return storageManager;
}
