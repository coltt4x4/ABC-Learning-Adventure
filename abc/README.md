# ABC Learning Adventure

## Overview

ABC Learning Adventure is a free, browser-based educational game designed for children ages 3-7 and language learners of all ages. The application focuses on teaching letter recognition, uppercase and lowercase letters, alphabet sequencing, and basic vocabulary through interactive activities.

## Educational Objectives

- Letter recognition (uppercase and lowercase)
- Alphabet sequencing
- Letter pronunciation
- Basic vocabulary building
- Listening comprehension
- Hand-eye coordination
- Independent learning

## Features

- Multilingual support (English, Spanish, French, German, Italian, Portuguese)
- Three difficulty levels
- Responsive design for all devices
- Offline functionality
- Privacy-focused design (no data collection)
- Accessibility features (WCAG 2.2 AA compliance)
- Achievement system
- Local data storage

## Technologies Used

- HTML5
- CSS3
- Vanilla JavaScript (ES modules)
- Web Speech API
- Web Audio API
- LocalStorage
- Service Worker
- Progressive Web App

## Installation

To run the application locally:

1. Clone or download the repository
2. Serve the files using a local HTTP server:

bash
python3 -m http.server 8080
code
Copy


3. Open `http://localhost:8080` in your browser

## Directory Structure

abc/
├── index.html
├── manifest.webmanifest
├── sw.js
├── README.md
├── CHANGELOG.md
├── PRIVACY.md
├── TESTING.md
├── css/
│ ├── main.css
│ ├── responsive.css
│ └── accessibility.css
├── js/
│ ├── app.js
│ ├── router.js
│ ├── language.js
│ ├── storage.js
│ └── games/
├── languages/
│ ├── en.json
│ ├── es.json
│ ├── fr.json
│ ├── de.json
│ ├── it.json
│ └── pt.json
├── assets/
│ ├── icons/
│ ├── illustrations/
│ └── achievements/
└── tests/
code
Copy


## Supported Languages

- English
- Spanish
- French
- German
- Italian
- Portuguese

## Difficulty Levels

1. **Beginner** (Ages 3-4): Large uppercase letters, simple illustrations, no time limits
2. **Explorer** (Ages 4-5): Uppercase and lowercase letters, picture matching, basic sequencing
3. **Adventurer** (Ages 5-7): Advanced recognition, vocabulary, listening exercises

## Privacy Policy

This application collects no personal data. All user progress and preferences are stored locally in your browser's storage. No information is transmitted to any external servers.

## Accessibility

The application is designed to meet WCAG 2.2 AA accessibility standards, including:
- Keyboard navigation
- Screen reader support
- High contrast mode
- Reduced motion support
- Sufficient color contrast

## Development

This project follows the Leo Interactive principles of designing technology that serves people rather than exploits them. The application is lightweight, privacy-conscious, and suitable for deployment in low-resource environments.

## Contributing

For contribution guidelines, please see the DEVELOPMENT_STATUS.md file.

## License

This project is licensed under the MIT License - see the LICENSE file for details.
