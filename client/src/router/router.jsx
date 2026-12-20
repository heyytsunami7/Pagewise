import { createBrowserRouter } from "react-router-dom";
import AdminHome from "../admin/AdminHome";
import AdminLayout from "../admin/AdminLayout";
import AdminRoute from "../PrivateRoute/AdminRoute";
import UserRoute from "../PrivateRoute/UserRoute";
import App from "../App";
import Home from "../home/Home";
import Shop from "../shop/Shop";
import SingleBook from "../shop/SingleBook";
import Checkout from "../checkout/Checkout";
import MyOrders from "../orders/MyOrders";
import HelpPage from "../help/HelpPage";
import Signup from "../components/Signup";
import Login from "../components/Login";
import Logout from "../components/Logout";
import ErrorPage from "../components/ErrorPage";
import NotFound from "../components/NotFound";
import { bookLoader } from "../api/books";
import AdminBooks from "../admin/AdminBooks";
import AddBook from "../admin/AddBook";
import EditBook from "../admin/EditBook";
import { adminBookLoader } from "../api/adminBooks";
import AdminOrders from "../admin/AdminOrders";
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
          { path: "/checkout", element: <UserRoute><Checkout /></UserRoute> },
          { path: "/orders", element: <UserRoute><MyOrders /></UserRoute> },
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
          { index: true, element: <AdminHome /> },
          { path: "books", element: <AdminBooks /> },
          { path: "books/new", element: <AddBook /> },
          { path: "books/:id/edit", element: <EditBook />, loader: adminBookLoader },
          { path: "orders", element: <AdminOrders /> },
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