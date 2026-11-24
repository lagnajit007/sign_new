# Sanjog sign model

The sign classifier (`models/model.p`, a scikit-learn MLP: 42 hand-shape
features → 36 signs, A–Z and 0–9) lives here.

**Production does not deploy this folder.** The web app runs the same model
itself: `export_model.py` writes the weights to `src/lib/recognizer/model.json`,
which is used in the browser for instant feedback and in `/api/attempts` to
verify each result before awarding XP.

- `export_model.py`: export weights and parity fixtures after retraining (`npm run export:model`)

Parity between Python and TypeScript is checked by `npm run test:model`.

`model.p` is a pickle: only ever load a file you trained yourself. The old
Flask reference server was removed in the security pass (see docs/security.md);
it is in git history if you need it.
