# Contributing to Sanjog

Thanks for helping. Bug reports, fixes and improvements are all welcome.

## Reporting a bug or idea

Open an issue at https://github.com/lagnajit007/sign_new/issues with what you expected, what happened, and steps to reproduce (browser, device and camera help for recognition issues). Please don't include personal data. Security problems go through [SECURITY.md](./SECURITY.md) instead.

## Making a change

1. Fork the repo and create a branch from `main`.
2. Set up the project as described in the [README](./README.md#getting-started). You need your own Clerk application and Postgres database; never commit `.env.local` or real keys.
3. Keep changes focused. Match the existing style: TypeScript, Tailwind tokens from `src/app/globals.css`, Arc components from `src/components/arc`.
4. Run the checks before opening a pull request:

   ```bash
   npm run typecheck
   npm run lint
   npm run test:model && npm run test:practice && npm run test:analytics && npm run test:security
   npm run build
   ```

5. If you change the database, add a migration with `npm run db:migrate` and commit it with your change.
6. Open a pull request that explains what changed and why, with screenshots for UI changes.

## Recognition model

The trained model lives in `backend/models/model.p` and is exported to `src/lib/recognizer` with `npm run export:model`. If you retrain it, run `npm run test:model` to confirm the TypeScript recognizer matches.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](./LICENSE).
