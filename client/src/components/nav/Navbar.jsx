import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import inkLogo from "@/assets/logo/pagewise-wordmark-ink.png";
import creamLogo from "@/assets/logo/pagewise-wordmark-cream.png";
import AccountMenu from "@/components/nav/AccountMenu";
import CartButton from "@/components/nav/CartButton";
import NavSearch from "@/components/nav/NavSearch";
import ThemeToggle from "@/components/nav/ThemeToggle";
import { useAuthStore } from "@/store/authStore";
import { shopSearchPath } from "@/utils/shopQuery";

// Shop is the real catalogue page; the rest jump to sections of the home page.
const MENU = [
    { label: "Shop", to: "/shop" },
    { label: "Trending", to: "/#trending" },
    { label: "Categories", to: "/#categories" },
    { label: "New", to: "/#new" },
    { label: "Best sellers", to: "/#best" },
];

/**
 * The Pagewise navbar (spec 5.1): sticky, 68px, logo, menu, search, theme switch, cart and account.
 *   <Navbar cartCount={3} onCartClick={openCart} />
 * Search sends the visitor to /shop?q=... . The menu hides on narrow screens (under 1000px), and
 * under 700px the search drops to its own row.
 */
export default function Navbar({ cartCount = 0, onCartClick }) {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const user = useAuthStore((state) => state.user);
    const isAdmin = useAuthStore((state) => state.isAdmin);
    const loading = useAuthStore((state) => state.loading);
    const logout = useAuthStore((state) => state.logout);

    const search = (q) => navigate(shopSearchPath(q));
    const logOut = () =>
        logout().then(
            () => toast.success("Logged out"),
            () => toast.error("Could not sign out. Try again."),
        );

    return (
        <header className="sticky top-0 z-30 border-b-2.5 border-ink bg-paper pt-[env(safe-area-inset-top,0px)]">
            <div className="mx-auto flex h-[68px] max-w-[1200px] items-center justify-between gap-[72px] px-6 lt700:h-auto lt700:flex-wrap lt700:justify-start lt700:gap-2.5 lt700:pb-3 lt700:pt-2.5">
                {/* left group: logo and menu. On a phone the groups dissolve (contents), so the wrapped row works as before. */}
                <div className="flex min-w-0 items-center gap-[72px] lt700:contents">
                    <Link to="/" aria-label="Pagewise home" className="flex flex-none items-center">
                        <img src={inkLogo} alt="" className="block h-[34px] w-auto dark:hidden" />
                        <img src={creamLogo} alt="" className="hidden h-[34px] w-auto dark:block" />
                    </Link>
                    <nav aria-label="Main" className="flex gap-7 font-mono text-[13px] font-bold uppercase tracking-[.04em] lt1000:hidden">
                        {MENU.map(({ label, to }) => (
                            <Link
                                key={label}
                                to={to}
                                className="relative whitespace-nowrap transition-colors hover:text-acc after:absolute after:inset-x-0 after:-bottom-[7px] after:h-[3px] after:origin-left after:scale-x-0 after:bg-acc after:transition-transform after:duration-[250ms] hover:after:scale-x-100 motion-reduce:after:transition-none"
                            >
                                {label}
                            </Link>
                        ))}
                    </nav>
                </div>
                {/* right group: search, theme, cart and account */}
                <div className="flex min-w-0 flex-1 items-center justify-end gap-6 lt700:contents">
                    <NavSearch
                        onSearch={search}
                        onPick={(book) => navigate(`/book/${book._id}`)}
                        defaultValue={params.get("q") ?? ""}
                        className="transition-[opacity,transform,visibility] duration-[250ms] motion-reduce:transition-none [.hs-on_&]:pointer-events-none [.hs-on_&]:invisible [.hs-on_&]:-translate-y-1.5 [.hs-on_&]:opacity-0 lt700:order-3 lt700:max-w-none lt700:basis-full lt700:[.hs-on_&]:hidden"
                    />
                    <ThemeToggle className="lt700:ml-auto" />
                    <CartButton count={cartCount} onClick={onCartClick} />
                    {!loading && <AccountMenu user={user} isAdmin={isAdmin} onLogout={logOut} />}
                </div>
            </div>
        </header>
    );
}