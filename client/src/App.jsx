import { Outlet } from "react-router-dom";
import Navbar from "@/components/nav/Navbar";
import SpineShelf from "@/components/SpineShelf";
import Footer from "@/components/footer/Footer";
import Bookmark from "@/components/Bookmark";
import ScrollManager from "@/components/ScrollManager";
import { useCartSync } from "@/hooks/useCartSync";
import { useCartStore } from "@/store/cartStore";

// The frame around every public page: navbar on top, the page itself, a shelf of spines,
// the footer, and the bookmark ribbon down the right edge. It keeps the cart in step with the login
// and shows the cart count on the navbar.
function App() {
  useCartSync();
  const cartCount = useCartStore((state) => state.totals.itemCount);
  return (
    <>
      <ScrollManager />
      <Navbar cartCount={cartCount} />
      <main className="min-h-screen">
        <Outlet />
      </main>
      <SpineShelf />
      <Footer />
      <Bookmark />
    </>
  );
}

export default App;