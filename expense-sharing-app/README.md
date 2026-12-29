# Hisaab: expense sharing app

Track shared expenses, see who owes whom, and settle up in as few payments as possible. It runs entirely in the browser, with no backend.

Built with React, React Router, Redux Toolkit, Tailwind CSS and Vite.

## Run it

Needs Node 22.12 or newer.

```bash
npm install
npm run dev       # http://localhost:5173
npm test          # tests for splitting, balances and debt simplification
npm run build     # production build in dist/
```

Choose **Open the sample account** on the login page to explore with data already in place (or log in as `asha@example.com` with `demo1234` after opening it once).

## Deploy

Page refreshes on routes like `/groups/abc` are already handled by `vercel.json` and `public/_redirects`.

- **Vercel:** push to GitHub and import the repository, or run `npx vercel --prod`.
- **Netlify:** push to GitHub and import the repository, or run `npm run build`, then `npx netlify deploy --prod --dir=dist`.

## How it is organised

```
src/
  app/          store setup, Local Storage persistence
  features/     Redux slices (users, auth, groups, expenses, settlements) and hooks
  lib/          plain functions: money, splits, balances, password hashing
  components/   shared interface pieces
  pages/        one file per route
tests/          tests for lib/
```

## Design decisions

- **State is normalised.** Each slice uses `createEntityAdapter`, and records refer to each other by id. Deleting a group also deletes its expenses and payments.
- **Balances are derived, never stored.** They are recalculated from expenses and payments, so they cannot go out of date.
- **Money is stored in whole paise or cents.** Splits always add up to the exact total. Splitting ₹100 three ways gives 33.34, 33.33 and 33.33.
- **Simplify debts finds the true minimum.** People are divided into as many zero-sum sets as possible (dynamic programming over subsets), and a set of *k* people needs *k − 1* payments. Above 15 unsettled people it uses a greedy method, which needs at most *n − 1* payments but may not be the minimum.
- **Only an expense's creator can edit or delete it.** The rule is checked in the Redux thunk as well as the interface.
- **State is saved to Local Storage** on every change and synced between open tabs.

## Limits of a client-side app

- Data stays in one browser. Group codes only find groups created in that same browser.
- Passwords are hashed with PBKDF2 but this is a simulation of login, not real security. Anyone with access to the browser can read or change the data.
- Login needs HTTPS or `localhost`, because browsers only offer hashing there.
