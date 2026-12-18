// Router for ABC Learning Adventure
import { loadLanguageMenu } from '../languages/en.json';

class Router {
    constructor() {
        this.routes = new Map();
        this.currentRoute = null;
        this.container = document.getElementById('app-container');
        this.init();
    }

    init() {
        // Set up route handlers
        this.routes.set('home', this.loadHome.bind(this));
        this.routes.set('language', this.loadLanguage.bind(this));
        this.routes.set('settings', this.loadSettings.bind(this));
        this.routes.set('learn', this.loadLearn.bind(this));
        this.routes.set('find-letter', this.loadFindLetter.bind(this));
        this.routes.set('match-letters', this.loadMatchLetters.bind(this));
        this.routes.set('listen', this.loadListen.bind(this));
        this.routes.set('alphabet-order', this.loadAlphabetOrder.bind(this));
        this.routes.set('trace', this.loadTrace.bind(this));
        this.routes.set('match-picture', this.loadMatchPicture.bind(this));
        this.routes.set('achievements', this.loadAchievements.bind(this));

        // Handle navigation
        this.setupNavigation();
        
        // Load initial route
        this.navigateTo('home');
    }

    setupNavigation() {
        // Handle back button navigation
        window.addEventListener('popstate', (event) => {
            const path = window.location.pathname.split('/').pop();
            this.navigateTo(path || 'home');
        });

        // Handle clicks on navigation links
        document.addEventListener('click', (event) => {
            const link = event.target.closest('[data-route]');
            if (link) {
                event.preventDefault();
                const route = link.dataset.route;
                this.navigateTo(route);
            }
        });
    }

    navigateTo(route) {
        if (this.routes.has(route)) {
            this.routes.get(route)();
            this.currentRoute = route;
            // Update browser history
            window.history.pushState({}, '', `#${route}`);
        } else {
            console.warn(`Route not found: ${route}`);
            this.navigateTo('home');
        }
    }

    async loadHome() {
        try {
            // Show loading state
            this.container.innerHTML = '<div class="loading">Loading main menu...</div>';
            
            // Render home menu
            const menuHTML = `
                <div class="card">
                    <h2>Welcome to ABC Learning Adventure</h2>
                    <p>Learn letters, sounds, and vocabulary in a fun, safe environment.</p>
                    <div class="grid grid-3">
                        <button class="btn btn-primary" data-route="learn">Learn the Alphabet</button>
                        <button class="btn btn-primary" data-route="find-letter">Find the Letter</button>
                        <button class="btn btn-primary" data-route="match-letters">Match the Letters</button>
                        <button class="btn btn-primary" data-route="listen">Listen and Choose</button>
                        <button class="btn btn-primary" data-route="alphabet-order">Alphabet Order</button>
                        <button class="btn btn-primary" data-route="trace">Trace the Letter</button>
                        <button class="btn btn-primary" data-route="match-picture">Match the Picture</button>
                        <button class="btn btn-secondary" data-route="achievements">My Achievements</button>
                        <button class="btn btn-secondary" data-route="settings">Settings</button>
                    </div>
                </div>
            `;
            
            this.container.innerHTML = menuHTML;
        } catch (error) {
            console.error('Error loading home:', error);
            this.container.innerHTML = '<div class="error">Failed to load home menu</div>';
        }
    }

    loadLanguage() {
        this.container.innerHTML = `
            <div class="card">
                <h2>Select Language</h2>
                <div class="grid grid-3">
                    <button class="btn btn-primary" data-language="en">English</button>
                    <button class="btn btn-primary" data-language="es">Spanish</button>
                    <button class="btn btn-primary" data-language="fr">French</button>
                    <button class="btn btn-primary" data-language="de">German</button>
                    <button class="btn btn-primary" data-language="it">Italian</button>
                    <button class="btn btn-primary" data-language="pt">Portuguese</button>
                </div>
                <button class="btn btn-outline" data-route="home">Back to Home</button>
            </div>
        `;
        
        // Add event listeners for language buttons
        const languageButtons = this.container.querySelectorAll('[data-language]');
        languageButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                const language = e.target.dataset.language;
                // This would be implemented in language.js
                console.log(`Selected language: ${language}`);
            });
        });
    }

    loadSettings() {
        this.container.innerHTML = `
            <div class="card">
                <h2>Settings</h2>
                <div class="form-group">
                    <label for="language-select">Language</label>
                    <select id="language-select">
                        <option value="en">English</option>
                        <option value="es">Spanish</option>
                        <option value="fr">French</option>
                        <option value="de">German</option>
                        <option value="it">Italian</option>
                        <option value="pt">Portuguese</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="difficulty-select">Difficulty Level</label>
                    <select id="difficulty-select">
                        <option value="1">Beginner (Ages 3-4)</option>
                        <option value="2">Explorer (Ages 4-5)</option>
                        <option value="3">Adventurer (Ages 5-7)</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>
                        <input type="checkbox" id="speech-toggle"> Enable Speech
                    </label>
                </div>
                <div class="form-group">
                    <label>
                        <input type="checkbox" id="sound-effects-toggle"> Enable Sound Effects
                    </label>
                </div>
                <div class="form-group">
                    <label>
                        <input type="checkbox" id="high-contrast-toggle"> High Contrast Mode
                    </label>
                </div>
                <button class="btn btn-outline" data-route="home">Back to Home</button>
            </div>
        `;
    }

    // Placeholder implementations for other routes
    loadLearn() {
        this.container.innerHTML = `
            <div class="card">
                <h2>Learn the Alphabet</h2>
                <p>This feature is currently under development.</p>
                <button class="btn btn-outline" data-route="home">Back to Home</button>
            </div>
        `;
    }

    loadFindLetter() {
        this.container.innerHTML = `
            <div class="card">
                <h2>Find the Letter</h2>
                <p>This feature is currently under development.</p>
                <button class="btn btn-outline" data-route="home">Back to Home</button>
            </div>
        `;
    }

    loadMatchLetters() {
        this.container.innerHTML = `
            <div class="card">
                <h2>Match the Letters</h2>
                <p>This feature is currently under development.</p>
                <button class="btn btn-outline" data-route="home">Back to Home</button>
            </div>
        `;
    }

    loadListen() {
        this.container.innerHTML = `
            <div class="card">
                <h2>Listen and Choose</h2>
                <p>This feature is currently under development.</p>
                <button class="btn btn-outline" data-route="home">Back to Home</button>
            </div>
        `;
    }

    loadAlphabetOrder() {
        this.container.innerHTML = `
            <div class="card">
                <h2>Alphabet Order</h2>
                <p>This feature is currently under development.</p>
                <button class="btn btn-outline" data-route="home">Back to Home</button>
            </div>
        `;
    }

    loadTrace() {
        this.container.innerHTML = `
            <div class="card">
                <h2>Trace the Letter</h2>
                <p>This feature is currently under development.</p>
                <button class="btn btn-outline" data-route="home">Back to Home</button>
            </div>
        `;
    }

    loadMatchPicture() {
        this.container.innerHTML = `
            <div class="card">
                <h2>Match the Picture</h2>
                <p>This feature is currently under development.</p>
                <button class="btn btn-outline" data-route="home">Back to Home</button>
            </div>
        `;
    }

    loadAchievements() {
        this.container.innerHTML = `
            <div class="card">
                <h2>My Achievements</h2>
                <p>This feature is currently under development.</p>
                <button class="btn btn-outline" data-route="home">Back to Home</button>
            </div>
        `;
    }
}

// Export for module usage
const router = new Router();

// Export for testing
export { router };

// Initialize router on module load
export function initializeRouter() {
    // This function is called by app.js
    return router;
}
