# Deploying to Vercel

Two Vercel projects from one repository: the **server** (the API, with its daily cron) and the
**client** (the web app). The order matters, because each needs the other's address.

## 1. MongoDB Atlas

1. Make a database user, and copy the connection string (`MONGODB_URI`).
2. **Network Access:** allow `0.0.0.0/0`. Vercel's addresses change, so they cannot be listed.
3. Pick a database name for production, such as `BookInventory`. It must **not** end in `_dev` or
   `_test`; the seed script treats those as safe to wipe.

## 2. The server project

1. Vercel → **Add New → Project** → import this repository.
2. **Root Directory:** `server`. **Framework Preset:** Other. Leave the build settings empty.
   Under **Settings → General → Node.js Version** pick 22.x or 24.x: the database driver needs
   Node 22.24 or newer (`engines` in `server/package.json`).
3. Add these environment variables (Production):

| Variable                                 | Value                                                                           |
| ---------------------------------------- | ------------------------------------------------------------------------------- |
| `MONGODB_URI`, `DB_NAME`                 | From step 1                                                                     |
| `FIREBASE_SERVICE_ACCOUNT_KEY`           | The service account JSON on **one line** (Firebase → Project settings → Service accounts → Generate new private key) |
| `ADMIN_EMAILS`                           | Your email. It must be verified in Firebase                                     |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Test-mode keys                                                                  |
| `CRON_SECRET`                            | A long random string (see the server README)                                    |
| `CORS_ORIGINS`                           | Leave for now; step 5                                                           |

4. Deploy, then open `https://<your-server>.vercel.app/health`. It should answer
   `{"ok":true,"db":true}`.

## 3. Load the books

The seed script refuses any database that is not `_dev` or `_test` unless you say so twice. From
`server/`, with values typed in the terminal (they win over `.env`):

```powershell
$env:MONGODB_URI = "<the Atlas connection string>"
$env:DB_NAME = "BookInventory"
$env:ALLOW_PROD_SEED = "yes-i-am-sure"
npm run seed -- --db BookInventory
```

Close that terminal afterwards so the values do not linger. A re-seed never changes prices, stock
or orders of books already in the shop.

## 4. The client project

1. **Add New → Project** → the same repository.
2. **Root Directory:** `client`. **Framework Preset:** Vite.
3. Environment variables (Production):

| Variable               | Value                                                       |
| ---------------------- | ----------------------------------------------------------- |
| `VITE_API_URL`         | The server's address from step 2, with no trailing slash    |
| `VITE_FIREBASE_CONFIG` | Your Firebase web app config as one line of JSON            |

4. Deploy. `client/vercel.json` makes addresses like `/shop` work when opened directly.

## 5. Let the two talk to each other

1. Server project → set `CORS_ORIGINS` to the client's address (for example
   `https://pagewise.vercel.app`, no trailing slash) → **redeploy** the server. Vercel only reads
   changed variables on a new deploy.
2. Firebase console → **Authentication → Settings → Authorized domains** → add the client's domain.
   Without it, Google sign-in fails.

## 6. Check it

- Sign up, add a book to the cart, pay with a Razorpay test card, and see the order under My orders.
- Log in with your admin email: `/admin` shows the numbers, and **Orders** lets you ship the order.
- Server project → **Settings → Cron Jobs** → run `/cron/release-orders` by hand. It should answer
  200 (a 403 means `CRON_SECRET` is not set, a 401 means it does not match).

## Keep it awake

Atlas free clusters pause after about 60 days with no connections, and Vercel functions are slow on
the first request after a quiet spell. `.github/workflows/keepalive.yml` calls the API's `/health`
(which also checks the database) and the site every 10 minutes.

1. In the GitHub repo open **Settings → Secrets and variables → Actions → Variables**.
2. Add `API_URL` (the server project's address, no trailing slash) and, if you like, `SITE_URL`
   (the client project's address).
3. Run it once from the **Actions** tab (Keep alive → Run workflow). A red run means the site or the
   database is down, and GitHub emails you.

GitHub starts scheduled runs a few minutes late at busy times and switches them off after 60 days
without any repo activity; a commit or a manual run turns them back on.

## Known limits

- Razorpay is in test mode: no real money moves, and refunds for orders that timed out after payment
  (the **Refund needed** filter in admin) are done by hand in the Razorpay dashboard.
- On Vercel's free plan the cron runs once a day. Books held by an abandoned checkout also come back
  whenever another shopper starts a checkout.
