# Security Policy

## Supported versions

Only the latest release (the `main` branch) gets fixes.

## Reporting a vulnerability

Please do not open a public issue. On GitHub, open this repository's **Security** tab and choose
**Report a vulnerability** to send a private report. Include what you found, how to reproduce it,
and what it lets someone do.

This is a small hobby project, so replies may take a few days.

## Keeping secrets safe

- `.env` files are ignored by git. Never commit one. `.env.example` files hold names only.
- Anything starting with `VITE_` is built into the web page and public.
- The Razorpay keys, the Firebase service account and `CRON_SECRET` live only on the server.
- Payments run in Razorpay test mode; no real card is charged.
