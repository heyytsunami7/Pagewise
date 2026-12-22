import { Outlet } from "react-router-dom";
import Navbar from "@/components/nav/Navbar";
import SpineShelf from "@/components/SpineShelf";
import Footer from "@/components/footer/Footer";
import Bookmark from "@/components/Bookmark";
import ScrollManager from "@/components/ScrollManager";
import SkipLink from "@/components/SkipLink";
import CartDrawer from "@/cart/CartDrawer";
import { useCartSync } from "@/hooks/useCartSync";
import { useCartDrawer } from "@/store/cartDrawerStore";
import { useCartStore } from "@/store/cartStore";

// The frame around every public page: navbar on top, the page itself, a shelf of spines,
// the footer, and the bookmark ribbon down the right edge. It keeps the cart in step with the login
// and shows the cart count on the navbar; the cart button opens the cart drawer.
function App() {
  useCartSync();
  const cartCount = useCartStore((state) => state.totals.itemCount);
  const showCart = useCartDrawer((state) => state.show);
  return (
    <>
      <SkipLink />
      <ScrollManager />
      <Navbar cartCount={cartCount} onCartClick={showCart} />
      <main id="main" tabIndex={-1} className="min-h-screen focus:outline-none">
        <Outlet />
      </main>
      <SpineShelf />
      <Footer />
      <Bookmark />
      <CartDrawer />
    </>
  );
}

export default App;