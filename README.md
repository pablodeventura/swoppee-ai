# Una frase al giorno

A family app for learning Italian one sentence a day (Shenker-style drill).

- `index.html` is the built site (GitHub Pages). Do not edit it by hand.
- `src/template.html` is the app. `src/build.py <out> --web` builds it with `src/backend.json`.
- No personal data lives in this repository: learner names, sentences and progress are in the database, behind the family login and row-level security. The key in `backend.json` is a publishable key, meant to be public.

## Release checks

Run from the repository root with Python 3, Node.js and Chrome on Windows.

    python src/build.py --web --both
    node tests/regression.cjs
    node tests/spacing.cjs
    python tests/browser.py
    git diff --check

The browser test uses a temporary profile and synthetic data. The sync tests simulate a database. They do not check production permissions. Keep local learner exports outside this repository. Only public configuration belongs in src/backend.json.

## Saving and recovery

A progress update matches the learner ID and the previous server updated_at value. A conflicting update leaves the local work pending. Back up local work before accepting the server copy. The backup contains private learner records. Store it privately. Older app versions can still perform unconditional writes, so refresh open devices after publishing.

The family account shares exam controls. Confirmation prevents accidental unlocks. Separate adult privileges would require a distinct identity and server-side permissions.
