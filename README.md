# Wishiel

Wishiel is a personal wishlist that runs in the browser and keeps its data on the device. It has no account, backend, or cloud sync.

## Features

- Add and edit wishes with notes, images, categories, links, target dates, and approximate prices.
- Track waiting time, mark wishes achieved or discarded, and review their history.
- View personal statistics and waiting milestones.
- Choose a palette and light or dark mode, and export or restore a local backup.
- Install the app as a PWA in supported browsers.

Wishiel stores app data in the browser's IndexedDB. Hosting the static site on GitHub Pages does not send wishlist data to GitHub; it stays in the browser on the device where it was entered. A browser's local storage is separate per device and browser profile.

## Run locally

Requirements: Node.js 22 or newer.

```sh
npm ci
npm run dev
```

Create a production build with:

```sh
npm run build
```

## GitHub Pages

The `Deploy to GitHub Pages` workflow builds the app and publishes it to `https://ptanyasalas.github.io/wishiel/` whenever changes are pushed to `main`. GitHub Pages must use **GitHub Actions** as its deployment source.

## Android

The `android/` directory contains the Capacitor Android project. Use Android Studio or the provided npm scripts to build an Android package.

