import { useRef, useState } from "react";
import SuggestSearch from "@/components/SuggestSearch";
import { useHideNavSearch } from "@/hooks/useHideNavSearch";

/**
 * The big search bar in the hero (spec 5.2): a tilted card with a hard shadow that turns orange
 * on focus, a magnifier, and a black Search button, with a dropdown of matching titles under it.
 * While it is on screen, the navbar's own search box steps aside.
 *   <HeroSearch onSearch={(q) => navigate(shopSearchPath(q))} onPick={(book) => navigate(`/book/${book._id}`)} />
 * onSearch gets the typed text, trimmed (possibly empty); onPick gets a chosen suggestion.
 */
export default function HeroSearch({ onSearch, onPick }) {
    const [query, setQuery] = useState("");
    const form = useRef(null);
    useHideNavSearch(form);

    return (
        <SuggestSearch
            formRef={form}
            value={query}
            onChange={setQuery}
            onSearch={onSearch}
            onPick={onPick}
            label="Search a title, author or mood"
            placeholder="Search a title, author or mood…"
            className="mx-auto w-[min(680px,100%)]"
            formClassName="flex -rotate-[.6deg] items-center gap-3 rounded-[14px] border-2.5 border-ink bg-card py-2 pl-[22px] pr-2 shadow-hard-lg focus-within:shadow-[6px_6px_0_rgb(var(--pri))] lt700:pl-4"
            inputClassName="min-w-0 flex-1 border-0 bg-transparent py-2 text-lg text-ink outline-none placeholder:text-mute lt700:text-base"
            listClassName="rounded-[14px]"
            leading={
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" className="h-[22px] w-[22px] flex-none">
                    <circle cx="11" cy="11" r="6.5" />
                    <path d="M16 16l4.5 4.5" />
                </svg>
            }
        >
            <button
                type="submit"
                className="rounded-[10px] bg-k px-6 py-3 font-display text-base font-extrabold leading-[normal] text-white transition-colors duration-200 hover:bg-acc hover:text-k"
            >
                Search
            </button>
        </SuggestSearch>
    );
}