# Aureus

![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Android](https://img.shields.io/badge/Android-3DDC84?style=for-the-badge&logo=android&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)

Personal Android app. Eclipse opens on Accounts, with Clipboard, Calculator and More in the bottom bar. Personal records live in SQLite and app-private storage. Some tools use external services.

**Before upgrading an existing install**, read the [Eclipse upgrade and backup guide (Spanish)](specs/redesign/README.md). Keep the existing installation and its data. Download the [Android APK](https://github.com/pablonortiz/aureus/releases/tag/v2.0.3) from GitHub Releases.

## Stack

| | |
|---|---|
| Framework | React Native bare (no Expo) |
| Language | TypeScript (strict) |
| Platform | Android only |
| Navigation | React Navigation v7 (Stack + Bottom Tabs) |
| State | Zustand |
| Database | SQLite (op-sqlite) |
| Icons | Feather, Material and custom artwork |
| UI | Custom components, dark mode only |
| Font | DM Sans (6 weights) |

## Modules

### 💰 Finance
ARS balance, USD conversion, categories, recurring payments, installments, trends and search. Review and import ARS entries from a Mercado Pago transaction CSV locally. Bank synchronization is not enabled.

### 🔒 Hidden Gallery
PIN-gated library behind the calculator. Import photos and videos through Android's picker or share sheet. Albums, favorites, trash, drag selection, zoom, notes and a read-only file check. The app does not add file-level encryption to the working library.

### 📋 Smart Clipboard
Links and notes organized by folders and tags. Search, pin, copy, share and open links. Private entries require a PIN.

### 📧 Gmail Accounts
Locally track platform registrations by Gmail address. Switch cards, set aliases, hide addresses and search across accounts. Supports pending, created and finished states. This feature does not read mail.

### Tasks
Lists, recurring tasks, reminders and an Android widget.

### 🎯 Focus / Deep Work
Pomodoro timer with configurable sessions. Daily focus task list with checkboxes. Completed session tracking.

### 🔍 Source Finder
Reverse image search for public posts using FxTwitter and SauceNAO. Keeps partial results and supports per-image retries.

### 🤖 Radar
AI-powered search query generator (Groq). Generates optimized queries for multiple platforms from a description. Searchable and saveable with notes.

### 🧮 Calculator
Basic calculator that also serves as a camouflage screen for the hidden gallery.

## Architecture

```
src/
├── app/                    # Entry point, navigation, providers
│   └── navigation/         # RootNavigator, MainTabNavigator, types
├── core/                   # Shared code
│   ├── components/         # Shared UI
│   ├── theme/              # Colors, typography, spacing, radii
│   ├── database/           # SQLite setup and migrations
│   ├── hooks/              # useAppPin, useUserName
│   └── types/              # Global interfaces
├── features/               # Self-contained modules
│   ├── backup/
│   ├── finance/
│   ├── gallery/
│   ├── clipboard/
│   ├── gmail-accounts/
│   ├── focus/
│   ├── source-finder/
│   ├── radar/
│   ├── tasks/
│   ├── calculator/
│   ├── home/
│   ├── modules/
│   └── profile/
└── assets/                 # Fonts, images, icons
```

Each module follows the pattern:
```
feature/
├── screens/      # Navigation screens
├── components/   # Feature-specific components
├── hooks/        # Custom hooks
├── store/        # Zustand slice
├── services/     # External APIs
├── database/     # SQLite queries
└── types/        # TypeScript interfaces
```

## Design System

Eclipse uses DM Sans, a midnight background (`#10121c`), raised surfaces (`#1a1d2a`), periwinkle actions (`#bfcbff`) and peach highlights (`#ffc397`). See [theme tokens](src/core/theme) and the [app icon](app-icons/eclipse.svg).

## Setup

Tested with Node 22.23.4, Android SDK 36 and JDK 17. Use Node 22.13+ for the SQLite tests. With mise, `mise use node@22.23.4` pins the tested version for this project. The recovery utilities use Python 3 with SQLite.

```bash
# Install dependencies
npm ci

# Verify
npx tsc --noEmit
npm run lint
npm test -- --runInBand
python3 -B -m unittest discover -s tools

# Run in development on a test emulator without personal data
npm start
npm run android

# Build release APK
cd android && ./gradlew :app:assembleRelease
# Output: android/app/build/outputs/apk/release/app-release.apk
```

## Database

The app opens `aureus.db` and offers an encrypted local copy before migrating recognized 1.x installations. Schema changes run inside a transaction in [database.ts](src/core/database/database.ts). The archive includes the SQLite snapshot and available original media, including trashed files. See the [offline recovery guide](specs/redesign/README.md#recuperar-una-copia). In-app restoration is not available.

Main tables: `app_settings`, `gmail_accounts`, `platforms`, `clipboard_links`, `clipboard_folders`, `finance_transactions`, `finance_recurring`, `finance_categories`, `focus_tasks`, `focus_sessions`, `gallery_media`, `gallery_folders`, `source_finder_searches`, `radar_searches`.

## External Services

| Service | Purpose |
|---|---|
| Dolar Blue API | USD exchange rate for finance |
| SauceNAO | Reverse image search |
| FxTwitter | Tweet image extraction |
| Groq API | AI query generation (Radar) |

## License

MIT
