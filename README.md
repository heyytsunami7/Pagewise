# Pagewise

A MERN book store, built commit by commit: browse and search a catalogue, keep a cart, pay with
Razorpay (test mode), get a library card for your order, and run the shop from an admin area.

## What it does

- **Shop:** home page, search with suggestions, filters, sorting, book pages with free reading links
- **Cart:** saved to your account, a receipt-style drawer with a barcode, "Buy now"
- **Checkout:** shipping address, Razorpay payment window, stock set aside for 15 minutes while you pay
- **Orders:** your past orders as library cards
- **Admin** (listed emails only): add, edit, archive and restore books; ship and deliver orders;
  shop numbers with a 30-day revenue chart

## Stack

| Part   | Tools                                                                                  |
| ------ | -------------------------------------------------------------------------------------- |
| Client | React 18, Vite, Tailwind CSS 3, zustand, React Router 6, Zod, Vitest + Testing Library |
| Server | Express, MongoDB (native driver), Zod, Vitest + Supertest + an in-memory MongoDB       |
| Auth   | Firebase Auth (email and password, Google); the server checks the ID token             |
| Money  | Razorpay, called over REST (no SDK), test mode                                         |

## Run it locally

You need Node 24, a MongoDB database (Atlas free tier is fine), and a Firebase project with
email/password and Google sign-in turned on.

```powershell
git clone <this repo>
cd Mern-Book-Store
```

**Server** (`http://localhost:3001`):

```powershell
cd server
copy .env.example .env
npm install
```

Fill in `.env` (see [server/README.md](server/README.md) for every variable): `MONGODB_URI`, a
`DB_NAME` ending in `_dev`, `FIREBASE_SERVICE_ACCOUNT_KEY`, your own email in `ADMIN_EMAILS`, and
Razorpay test keys in `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Without the Razorpay keys the
shop works but checkout answers 503. Then load the books and start:

```powershell
npm run seed
npm run dev
```

**Client** (`http://localhost:5173`):

```powershell
cd client
copy .env.example .env
npm install
npm run dev
```

Fill in `VITE_FIREBASE_CONFIG` (your Firebase web app config as one line of JSON). `VITE_API_URL`
already points at the local server. See [client/README.md](client/README.md).

To use the admin area, log in with an email listed in `ADMIN_EMAILS` (its address must be verified
in Firebase) and open `/admin`.

## Tests and checks

```powershell
cd server
npm run lint
npm test
```

```powershell
cd client
npm run lint
npm test
npm run build
```

The server tests start their own in-memory MongoDB (the first run downloads it). The same checks run
on every push in GitHub Actions (`.github/workflows/ci.yml`).

## Where things are

- `server/`: the API. Routes, services, schemas, the catalogue scripts, tests. Start with
  [server/README.md](server/README.md) for the endpoints, errors and environment.
- `client/`: the app. See [client/README.md](client/README.md).
- Book data and covers come from Open Library and Project Gutenberg. Prices and stock are generated
  demo data.

## Deploy

See [DEPLOY.md](DEPLOY.md) for putting it on Vercel.

## Security

See [SECURITY.md](SECURITY.md).
