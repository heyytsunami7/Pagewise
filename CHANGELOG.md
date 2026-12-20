# Changelog

## v1.0.0

The rebuilt Pagewise: a full rewrite of the first version, which is kept under the tag `legacy-v0`.

### Shop

- Home page with a hero, search suggestions, best sellers, new arrivals and category tiles
- Shop page with search, category, price and availability filters, sorting and paging in the address
- Book pages with a free reading link where the book is public domain
- Shipping, Returns and Contact pages, linked from the footer

### Cart and checkout

- A cart saved to your account, shown as a receipt with a barcode, with a fly-to-cart animation
- "Buy now", a shipping address form, and payment with Razorpay (test mode)
- Stock is set aside for 15 minutes while you pay, then released

### Orders

- A library card for each order, and a My orders page
- Free shipping over ₹999

### Admin

- Add, edit, archive and restore books
- Ship and deliver orders; orders that need a refund are listed
- Overview with revenue, orders, books running low, a 30-day chart and best sellers

### Under the hood

- Express API with Zod validation, Firebase token checks, rate limits and one error shape
- Tests for the API (an in-memory MongoDB) and the client, run by GitHub Actions on every push
- Error screens for crashes, a daily Vercel cron that releases held books

### Known limits

- Razorpay test mode only; refunds are done by hand
- It is a demo store: nothing is really shipped
- Chart days are cut at midnight UTC
