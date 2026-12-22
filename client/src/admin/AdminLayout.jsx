import { Link, NavLink, Outlet } from "react-router-dom";
import inkLogo from "@/assets/logo/pagewise-wordmark-ink.png";
import creamLogo from "@/assets/logo/pagewise-wordmark-cream.png";
import SkipLink from "@/components/SkipLink";
import ThemeToggle from "@/components/nav/ThemeToggle";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";

// The admin sections. Each one is added here when its page exists.
const SECTIONS = [
    { to: "/admin", label: "Overview", end: true },
    { to: "/admin/books", label: "Books" },
    { to: "/admin/orders", label: "Orders" },
];

const LINK =
    "whitespace-nowrap border-2.5 border-transparent px-4 py-2.5 font-mono text-[13px] font-bold uppercase leading-[normal] tracking-[.05em] transition-colors hover:border-ink";

/**
 * The frame around every admin page: a slim header with the logo, who is logged in, a way back to
 * the shop and the theme switch, and a sidebar of sections (a row of tabs on a narrow screen).
 * Put it under AdminRoute, which keeps everyone but admins out.
 */
export default function AdminLayout() {
    const user = useAuthStore((state) => state.user);

    return (
        <div className="min-h-screen bg-paper text-ink">
            <SkipLink />
            <header className="sticky top-0 z-30 border-b-2.5 border-ink bg-paper pt-[env(safe-area-inset-top,0px)]">
                <div className="mx-auto flex h-[68px] max-w-[1320px] items-center gap-4 px-6 lt560:gap-3">
                    <Link to="/admin" aria-label="Pagewise admin" className="flex items-center">
                        <img src={inkLogo} alt="" className="block h-[34px] w-auto dark:hidden" />
                        <img src={creamLogo} alt="" className="hidden h-[34px] w-auto dark:block" />
                    </Link>
                    <span className="rounded-pill border-2 border-ink px-3 py-0.5 font-mono text-xs uppercase leading-[normal] tracking-[.08em]">Admin</span>
                    <span className="ml-auto truncate font-mono text-xs text-mute lt700:hidden">{user?.email}</span>
                    <Link
                        to="/shop"
                        className="border-b-2 border-current font-mono text-[13px] font-bold uppercase leading-[normal] tracking-[.05em] transition-colors hover:text-hot lt700:ml-auto lt560:text-[11.5px]"
                    >
                        &larr; The shop
                    </Link>
                    <ThemeToggle />
                </div>
            </header>

            <div className="mx-auto grid max-w-[1320px] grid-cols-[210px_minmax(0,1fr)] items-start gap-8 px-6 py-8 lt900:grid-cols-1 lt900:gap-5">
                <nav aria-label="Admin" className="flex flex-col gap-1 lt900:flex-row lt900:overflow-x-auto lt900:border-b-2 lt900:border-ink lt900:pb-3">
                    {SECTIONS.map(({ to, label, end }) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={end}
                            className={({ isActive }) => cn(LINK, isActive && "border-ink bg-ink text-paper shadow-[3px_3px_0_rgb(var(--acc))]")}
                        >
                            {label}
                        </NavLink>
                    ))}
                </nav>
                <main id="main" tabIndex={-1} className="min-w-0 focus:outline-none">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}