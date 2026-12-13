import { createBrowserRouter } from "react-router-dom";
import App from "../App";
import Home from "../home/Home";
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
          { path: "/", element: <Home /> },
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