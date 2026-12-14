import { useState } from "react";
import SuggestSearch from "@/components/SuggestSearch";
import { cn } from "@/lib/utils";

/**
 * The navbar's search pill, with a dropdown of matching titles under it. It does not search
 * anything itself: when the visitor presses Enter or the magnifier it calls onSearch with what
 * they typed (trimmed, possibly empty), and when they choose a suggested title it calls onPick
 * with that book ({ _id, title, coverUrl }).
 *   <NavSearch onSearch={(q) => navigate(shopSearchPath(q))} onPick={(book) => navigate(`/book/${book._id}`)} />
 * defaultValue fills the box, for a page that already has a search going.
 */
export default function NavSearch({ onSearch, onPick, defaultValue = "", className }) {
    const [query, setQuery] = useState(defaultValue);

    return (
        <SuggestSearch
            value={query}
            onChange={setQuery}
            onSearch={onSearch}
            onPick={onPick}
            label="Search books or authors"
            placeholder="Search books or authors"
            className={cn("w-full max-w-[300px] flex-1", className)}
            formClassName="flex overflow-hidden rounded-pill border-2.5 border-ink bg-card focus-within:border-acc"
            inputClassName="min-w-0 flex-1 border-0 bg-transparent py-[9px] pl-4 pr-1.5 text-base text-ink outline-none placeholder:text-mute"
        >
            <button type="submit" aria-label="Search" className="grid place-items-center px-3.5 text-ink">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" className="h-[18px] w-[18px]">
                    <circle cx="11" cy="11" r="6.5" />
                    <path d="M16 16l4.5 4.5" />
                </svg>
            </button>
        </SuggestSearch>
    );
}