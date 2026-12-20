# Pagewise client

The React app. Vite, Tailwind CSS 3, hand-written shadcn-style components, zustand, React Router 6
(data router), Zod, react-hot-toast.

## Scripts

| Command              | What it does                                   |
| -------------------- | ---------------------------------------------- |
| `npm run dev`        | Start Vite at `http://localhost:5173`          |
| `npm run build`      | Production build into `dist/`                  |
| `npm run preview`    | Serve the built app                            |
| `npm run lint`       | ESLint, no warnings allowed                    |
| `npm test`           | Run every test once (Vitest + Testing Library) |
| `npm run test:watch` | Vitest in watch mode                           |

## Environment

Copy `.env.example` to `.env`.

| Variable                                | Notes                                                              |
| --------------------------------------- | ------------------------------------------------------------------ |
| `VITE_API_URL`                          | The server's address. `http://localhost:3001` locally              |
| `VITE_FIREBASE_CONFIG`                  | Your Firebase web app config as one line of JSON                   |
| `VITE_DEMO_EMAIL`, `VITE_DEMO_PASSWORD` | Optional. A shared demo login; the button hides if either is empty |

`VITE_` values are built into the page and visible to everyone: never put a secret here.

## Pages

| Address                 | Page                  | Who       |
| ----------------------- | --------------------- | --------- |
| `/`                     | Home                  | everyone  |
| `/shop`                 | Shop, filters, search | everyone  |
| `/book/:id`             | One book              | everyone  |
| `/shipping`, `/returns`, `/contact` | Help pages, linked from the footer | everyone |
| `/checkout`             | Address and payment   | logged in |
| `/orders`               | My orders             | logged in |
| `/login`, `/sign-up`    | Log in, sign up       | everyone  |
| `/admin`                | Overview and numbers  | admins    |
| `/admin/books`          | Books list            | admins    |
| `/admin/books/new`      | Add a book            | admins    |
| `/admin/books/:id/edit` | Edit a book           | admins    |
| `/admin/orders`         | Ship and deliver      | admins    |

The guards (`PrivateRoute/`) only decide what to show; the server checks every request again.

## Structure

- `src/api/`: `apiFetch` (adds the Firebase token, turns failures into `ApiError`) and one file per area
- `src/store/`: zustand stores (login, cart, cart drawer, theme)
- `src/hooks/`: `useFetch` (load, error, retry), `usePageTitle`, and friends
- `src/components/`: shared pieces; `components/ui/` holds buttons, chips, fields, states
- `src/home/`, `shop/`, `cart/`, `checkout/`, `orders/`, `admin/`: one folder per area, each file next to its test
- `src/schemas/`: Zod schemas for forms; `src/utils/`: small pure helpers
- `src/router/router.jsx`: every route

## Tests

Each test sits next to its file (`Thing.jsx`, `Thing.test.jsx`). Component tests start with
`// @vitest-environment jsdom`. The tests never call the real server: the API client or `useFetch`
is mocked.

jsdom has no `<dialog>.showModal()` or `Element.animate()`, so tests that need them stub them.
