# Noble Shields Mobile App Setup

This project is ready to run as:

- Web app
- Installable mobile browser app
- iPhone app through Capacitor
- Android app through Capacitor

## Local Web And API

```bash
npm install
npm start
```

Open:

```text
http://127.0.0.1:4173/index.html
```

The backend API stores shared app data in:

```text
data/state.json
```

## iPhone And Android Setup

Install dependencies:

```bash
npm install
```

Create native projects:

```bash
npm run mobile:setup
```

Open Android Studio:

```bash
npm run cap:open:android
```

Open Xcode on a Mac:

```bash
npm run cap:open:ios
```

## Production API URL

For real devices, deploy `server.js` to a reachable HTTPS host and set the API URL in `config.js`:

```js
window.NOBLE_API_BASE = "https://your-api-domain.com";
```

Native iPhone and Android builds should use HTTPS for login, incident reports, schedules, employee management, and time clock sync.

## Store Requirements

Apple App Store:

- Apple Developer account
- Xcode on macOS
- Bundle ID: `com.nobleshields.portal`
- App icons generated from `assets/icon-512.svg`

Google Play:

- Google Play Developer account
- Android Studio
- Package name: `com.nobleshields.portal`
- App icons generated from `assets/icon-512.svg`
