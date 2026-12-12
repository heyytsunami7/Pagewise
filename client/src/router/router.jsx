import { createBrowserRouter, Navigate } from "react-router-dom";
import App from "../App";
import Shop from "../shop/Shop";
import SingleBook from "../shop/SingleBook";
import Signup from "../components/Signup";
import Login from "../components/Login";
import Logout from "../components/Logout";
import ErrorPage from "../components/ErrorPage";
import NotFound from "../components/NotFound";
import { bookLoader } from "../api/books";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      {
        // pathless: it only gives every public page the same errorElement, shown inside the layout
        errorElement: <ErrorPage />,
        children: [
          // until the new home page exists, the front door is the shop
          { path: "/", element: <Navigate to="/shop" replace /> },
          { path: "/shop", element: <Shop /> },
          // public: the API lets guests read any book
          { path: "/book/:id", element: <SingleBook />, loader: bookLoader },
          { path: "*", element: <NotFound /> },
        ],
      },
    ],
  },
  {
    path: "/sign-up",
    element: <Signup />,
  },
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "logout",
    element: <Logout />,
  },
]);

export default router;