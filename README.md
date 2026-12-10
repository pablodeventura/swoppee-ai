# Una frase al giorno

A family app for learning Italian one sentence a day (Shenker-style drill).

- `index.html` is the built site (GitHub Pages). Do not edit it by hand.
- `src/template.html` is the app. `src/build.py <out> --web` builds it with `src/backend.json`.
- No personal data lives in this repository: learner names, sentences and progress are in the database, behind the family login and row-level security. The key in `backend.json` is a publishable key, meant to be public.
