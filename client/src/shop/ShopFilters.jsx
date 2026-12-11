import Chip from "@/components/ui/chip";
import { CATEGORIES } from "@/constants";
import { SORT_OPTIONS } from "@/utils/shopQuery";

/**
 * The shop's filter bar: category chips, an "In stock only" switch and a sort menu.
 *   <ShopFilters state={state} onChange={(changes) => ...} />
 * state is what readShopParams returns. onChange gets only what changed, e.g. { category: "Fantasy" }.
 */
export default function ShopFilters({ state, onChange }) {
    const sorts = SORT_OPTIONS.filter((option) => !option.onlyWithSearch || state.q);
    // with no sort chosen the server uses Best match for a search and Newest otherwise
    const shownSort = state.sort || (state.q ? "relevance" : "newest");

    return (
        <div className="mb-8 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
            <div role="group" aria-label="Category" className="flex flex-wrap gap-2.5">
                <Chip variant="tab" aria-pressed={!state.category} onClick={() => onChange({ category: "" })}>
                    All
                </Chip>
                {CATEGORIES.map((category) => (
                    <Chip key={category} variant="tab" aria-pressed={state.category === category} onClick={() => onChange({ category })}>
                        {category}
                    </Chip>
                ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
                <Chip variant="tab" aria-pressed={state.inStock} onClick={() => onChange({ inStock: !state.inStock })}>
                    In stock only
                </Chip>
                <label className="flex items-center gap-2 font-mono text-[13px] font-bold uppercase tracking-[.04em]">
                    Sort
                    <select
                        value={shownSort}
                        onChange={(event) => onChange({ sort: event.target.value })}
                        className="rounded-pill border-2.5 border-ink bg-card py-2 pl-4 pr-3 font-display text-[15px] font-bold normal-case leading-[normal] tracking-normal text-ink shadow-hard-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acc"
                    >
                        {sorts.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </label>
            </div>
        </div>
    );
}