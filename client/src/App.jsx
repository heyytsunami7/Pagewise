import { Outlet } from "react-router-dom";
import Navbar from "@/components/nav/Navbar";
import SpineShelf from "@/components/SpineShelf";
import Footer from "@/components/footer/Footer";
import Bookmark from "@/components/Bookmark";
import ScrollManager from "@/components/ScrollManager";

// The frame around every public page: navbar on top, the page itself, a shelf of spines,
// the footer, and the bookmark ribbon down the right edge.
function App() {
  return (
    <>
      <ScrollManager />
      <Navbar />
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