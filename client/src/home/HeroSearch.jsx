import { useRef, useState } from "react";
import { useHideNavSearch } from "@/hooks/useHideNavSearch";

/**
 * The big search bar in the hero (spec 5.2): a tilted card with a hard shadow that turns orange
 * on focus, a magnifier, and a black Search button. While it is on screen, the navbar's own
 * search box steps aside.
 *   <HeroSearch onSearch={(q) => navigate(shopSearchPath(q))} />
 * onSearch gets the typed text, trimmed (possibly empty).
 */
export default function HeroSearch({ onSearch }) {
    const [query, setQuery] = useState("");
    const form = useRef(null);
    useHideNavSearch(form);

    return (
        <form
            ref={form}
            role="search"
            onSubmit={(event) => {
                event.preventDefault();
                onSearch?.(query.trim());
            }}
            className="mx-auto flex w-[min(680px,100%)] -rotate-[.6deg] items-center gap-3 rounded-[14px] border-2.5 border-ink bg-card py-2 pl-[22px] pr-2 shadow-hard-lg focus-within:shadow-[6px_6px_0_rgb(var(--pri))] lt700:pl-4"
        >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" className="h-[22px] w-[22px] flex-none">
                <circle cx="11" cy="11" r="6.5" />
                <path d="M16 16l4.5 4.5" />
            </svg>
            <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search a title, author or mood…"
                aria-label="Search a title, author or mood"
                maxLength={100}
                className="min-w-0 flex-1 border-0 bg-transparent py-2 text-lg text-ink outline-none placeholder:text-mute lt700:text-base"
            />
            <button
                type="submit"
                className="rounded-[10px] bg-k px-6 py-3 font-display text-base font-extrabold leading-[normal] text-white transition-colors duration-200 hover:bg-acc hover:text-k"
            >
                Search
            </button>
        </form>
    );
}