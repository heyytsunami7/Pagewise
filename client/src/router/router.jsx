import { createBrowserRouter } from "react-router-dom";
import AdminLayout from "../admin/AdminLayout";
import AdminRoute from "../PrivateRoute/AdminRoute";
import UserRoute from "../PrivateRoute/UserRoute";
import App from "../App";
import Home from "../home/Home";
import Shop from "../shop/Shop";
import SingleBook from "../shop/SingleBook";
import HelpPage from "../help/HelpPage";
import Signup from "../components/Signup";
import Login from "../components/Login";
import Logout from "../components/Logout";
import ErrorPage from "../components/ErrorPage";
import NotFound from "../components/NotFound";
import { bookLoader } from "../api/books";
import { adminBookLoader } from "../api/adminBooks";

// Pages that are only downloaded when someone first opens them, so the first visit stays small.
// page(() => import("../x/X")) is a route that shows X; userPage keeps everyone but logged-in
// shoppers out. The /admin pages sit under AdminRoute, which keeps everyone but admins out.
const page = (load) => ({
  lazy: async () => {
    const { default: Page } = await load();
    return { element: <Page /> };
  },
});
const userPage = (load) => ({
  lazy: async () => {
    const { default: Page } = await load();
    return { element: <UserRoute><Page /></UserRoute> };
  },
});

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    // a crash in the layout itself (the navbar, the footer); pages have their own, below
    errorElement: <ErrorPage />,
    children: [
      {
        // pathless: it only gives every public page the same errorElement, shown inside the layout
        errorElement: <ErrorPage />,
        children: [
          { path: "/", element: <Home /> },
          { path: "/shop", element: <Shop /> },
          // public: the API lets guests read any book
          { path: "/book/:id", element: <SingleBook />, loader: bookLoader },
          // the footer's Help links
          { path: "/shipping", element: <HelpPage page="shipping" /> },
          { path: "/returns", element: <HelpPage page="returns" /> },
          { path: "/contact", element: <HelpPage page="contact" /> },
          // for logged-in shoppers: others are sent to log in and come back
          { path: "/checkout", ...userPage(() => import("../checkout/Checkout")) },
          { path: "/orders", ...userPage(() => import("../orders/MyOrders")) },
          { path: "*", element: <NotFound /> },
        ],
      },
    ],
  },
  {
    // everything under /admin is for admins only
    path: "/admin",
    element: (
      <AdminRoute>
        <AdminLayout />
      </AdminRoute>
    ),
    errorElement: <ErrorPage />,
    children: [
      {
        errorElement: <ErrorPage />,
        children: [
          { index: true, ...page(() => import("../admin/AdminHome")) },
          { path: "books", ...page(() => import("../admin/AdminBooks")) },
          { path: "books/new", ...page(() => import("../admin/AddBook")) },
          { path: "books/:id/edit", ...page(() => import("../admin/EditBook")), loader: adminBookLoader },
          { path: "orders", ...page(() => import("../admin/AdminOrders")) },
          { path: "*", element: <NotFound /> },
        ],
      },
    ],
  },
  {
    path: "/sign-up",
    element: <Signup />,
    errorElement: <ErrorPage />,
  },
  {
    path: "/login",
    element: <Login />,
    errorElement: <ErrorPage />,
  },
  {
    path: "logout",
    element: <Logout />,
    errorElement: <ErrorPage />,
  },
]);

export default router;