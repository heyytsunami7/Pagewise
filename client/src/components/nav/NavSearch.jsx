import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * The navbar's search pill. It does not search anything itself: when the visitor presses Enter
 * or the magnifier, it calls onSearch with what they typed (trimmed, possibly empty).
 *   <NavSearch onSearch={(q) => navigate(`/shop?q=${encodeURIComponent(q)}`)} />
 * defaultValue fills the box, for a page that already has a search going.
 */
export default function NavSearch({ onSearch, defaultValue = "", className }) {
    const [query, setQuery] = useState(defaultValue);

    return (
        <form
            role="search"
            onSubmit={(event) => {
                event.preventDefault();
                onSearch?.(query.trim());
            }}
            className={cn(
                "flex w-full max-w-[300px] flex-1 overflow-hidden rounded-pill border-2.5 border-ink bg-card focus-within:border-acc",
                className,
            )}
        >
            <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search books or authors"
                aria-label="Search books or authors"
                maxLength={100}
                className="min-w-0 flex-1 border-0 bg-transparent py-[9px] pl-4 pr-1.5 text-base text-ink outline-none placeholder:text-mute"
            />
            <button type="submit" aria-label="Search" className="grid place-items-center px-3.5 text-ink">
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    aria-hidden="true"
                    className="h-[18px] w-[18px]"
                >
                    <circle cx="11" cy="11" r="6.5" />
                    <path d="M16 16l4.5 4.5" />
                </svg>
            </button>
        </form>
    );
}