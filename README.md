# WoT Assistant Web

World of Tanks stats assistant - web version hosted on GitHub Pages.

## 🚀 GitHub Pages Deployment

### 1. Fork / clone repo
```bash
git clone https://github.com/TWOJA-NAZWA/wot-web-assistant.git
cd wot-web-assistant
```

### 2. Skonfiguruj klucz API (lokalnie)
Utwórz plik `.env` na podstawie `.env.example`:
```env
API_KEY=twój_klucz_z_developers.wargaming.net
```

⚠️ Plik `.env` **jest w .gitignore** i nigdy nie trafi do repozytorium.

### 3. Wersja webowa - klucz API w przeglądarce
Ponieważ GitHub Pages to hosting statyczny, klucz API nie może być ukryty po stronie serwera. Aplikacja prosi o wpisanie klucza w zakładce **Settings** → **API Configuration**. Klucz jest zapisywany wyłącznie w `localStorage` Twojej przeglądarki i nigdy nie opuszcza Twojego komputera.

### 4. Wdróż na GitHub Pages
W repozytorium na GitHub:
1. Settings → Pages
2. Source: Deploy from a branch
3. Branch: `main` (lub `master`), folder: `/web`
4. Save

Strona będzie dostępna pod: `https://TWOJA-NAZWA.github.io/wot-web-assistant/`

## 🔐 Bezpieczeństwo

- `.env` jest na liście `.gitignore` - nigdy nie commituj kluczy API
- `.env.example` zawiera tylko szablon bez prawdziwego klucza
- W wersji webowej klucz API jest podawany przez użytkownika w UI i przechowywany w `localStorage`
- Dane graczy (statystyki, oceny czołgów) są zapisywane wyłącznie w lokalnym almaceniu przeglądarki (`localStorage`)

## 📂 Struktura

```
web/
├── index.html          # Główny plik HTML
├── .gitignore          # Wyklucza .env, node_modules, dist itp.
├── .env.example        # Szablon zmiennych środowiskowy (do commitu)
├── css/style.css       # Style
├── js/
│   ├── config.js       # Stałe konfiguracyjne (bez klucza API)
│   ├── storage.js      # Warstwa localStorage (zastępuje SQLite)
│   ├── wn8.js          # Obliczenia WN8
│   ├── api.js          # Klient API Wargaming (fetch)
│   ├── ui.js           # Logika UI
│   └── main.js         # Punkt wejścia
└── assets/nations/     # Flagi narodowe
```

## 🛠️ Lokalne testowanie

Otwórz `web/index.html` w przeglądarce lub uruchom prosty serwer:
```bash
# Python 3
python -m http.server 8000 --directory web

# Node (npx)
npx serve web
```

Następnie otwórz `http://localhost:8000`.
