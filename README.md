# Kruthika Farming — New React App

This is a clean rebuild of the Kruthika Farming dashboard based on the files you provided.

## What changed

- Authentication and login are completely removed.
- Firebase/Auth dependencies are removed.
- No `PrivateRoute`.
- No `AuthContext`.
- No external database is required to run the app.
- Data is saved automatically in the browser using `localStorage`.
- The original farm concepts are retained:
  - Milk, Ghee and Honey production
  - Stock tracking
  - Product sales and income
  - Expenses with categories
  - Complaints
  - Notifications
  - Dashboard charts
  - About page
- The supplied Kruthika Farming logo is included in `public/logo.jpg`.

## Run in Visual Studio Code

1. Extract this ZIP.
2. Open the extracted `Kruthika-Farming-New` folder in Visual Studio Code.
3. Open Terminal -> New Terminal.
4. Run:

```bash
npm install
npm run dev
```

5. Vite will show a local address, normally:

```text
http://localhost:5173
```

Open that address in Chrome.

## Build for deployment

```bash
npm run build
```

The production files will be generated in the `dist` folder.

## Data

The application uses browser localStorage, so you can enter production/sales/expenses and the data will remain after refreshing the page in the same browser.

There is intentionally no login page in this version.
