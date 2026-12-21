# Contao Vite & SASS

This package automatically scans all directories for `.webpack` or `.vite` markers and creates the corresponding Vite and SASS builds.

For example, create directory structure like this:

```
my-project/
  files/
    themes/
      myTheme/
        img/
          logo.png
        scss/
          base.scss
        js/
          base.js
        .webpack
```

This will create `my-project/files/themes/myTheme/webpack/src` with a .public file and css, js dirs and sourcemaps files (can be disabled with --no-sourcemap).

Why .webpack? Historically reasons. Will be changed to .vite in the future.

## Installation

```bash
npm install sioweb-contao-webpack
```

## Nutzung

Add this scripts to your package.json:

```json
    "scripts": {
        "build": "sioweb-contao-build",
        "local": "NODE_ENV=development sioweb-contao-build",
        "dev": "NODE_ENV=development sioweb-contao-build --watch"
    },
```

Optionale Flags:
- `--watch`: Aktiviert den Watch-Modus.
- `--no-sourcemap`: Deaktiviert die Erstellung von Sourcemaps.
- `--no-public`: Deaktiviert das Erstellen des `.public` Markers.
