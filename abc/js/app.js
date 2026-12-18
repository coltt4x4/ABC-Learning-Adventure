// Main application entry point for ABC Learning Adventure
import { initializeRouter } from './router.js';
import { initializeLanguage } from './language.js';
import { initializeStorage } from './storage.js';

// DOM Ready Function
document.addEventListener('DOMContentLoaded', async () => {
    try {
        // Initialize core components
        await initializeStorage();
        await initializeLanguage();
        initializeRouter();
        
        // Hide loading overlay
        const loadingOverlay = document.getElementById('loading-overlay');
        if (loadingOverlay) {
            loadingOverlay.classList.add('hidden');
        }
        
        console.log('ABC Learning Adventure initialized successfully');
    } catch (error) {
        console.error('Failed to initialize application:', error);
        // Show error message to user
        const errorContainer = document.createElement('div');
        errorContainer.className = 'error-message';
        errorContainer.textContent = 'Failed to load application. Please refresh the page.';
        document.body.appendChild(errorContainer);
    }
});

// Global error handling
window.addEventListener('error', (event) => {
    console.error('Unhandled error:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
});

// Export for testing
export { initializeRouter, initializeLanguage, initializeStorage };
