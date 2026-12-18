# Una frase al giorno

A family app for learning Italian one sentence a day (Shenker-style drill).

- `index.html` is the built site (GitHub Pages). Do not edit it by hand.
- `src/template.html` is the app. `src/build.py <out> --web` builds it with `src/backend.json`.
- Learner records live in the protected database. Lesson clips in audio/*.bin are encrypted. Only quiz and sound-check MP3s are public. The key in `backend.json` is a publishable key, meant to be public.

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

## Audio publishing

Every web build runs tools/package_audio.py. Edit the private curriculum in sentences.json first (TICKLISH_CURRICULUM overrides the source). Include audio/, both generated pages and release.txt in the release before adding the new rows to Supabase. Direct database edits do not run a Pages build. Run tools/connect_audio.py with the publisher Python to refresh the private live inventory after database-only edits, then build and publish.

The publisher uses a sibling .voice Windows venv with tools/requirements.txt, paola.onnx and lessac.onnx plus their .onnx.json files (Piper rhasspy/piper-voices revision 890beba2eedb, it_IT paola medium and en_US lessac medium). Keep the venv, plaintext MP3 cache, curriculum, live.json and Windows-protected key outside Git. Run tools/connect_audio.py on initial setup or when changing Windows accounts. It signs in interactively and reuses the key from authenticated family metadata. Never publish this key or remove it from the account.

Run tests/audio_bank.py with the publisher Python to exercise incremental generation and verification. Every build decodes and checks every current clip, and verifies private clips against their plaintext MP3s after decryption.
