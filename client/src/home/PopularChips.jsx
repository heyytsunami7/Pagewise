import { useNavigate } from "react-router-dom";
import Chip from "@/components/ui/chip";
import { withShopParams } from "@/utils/shopQuery";

const SHOWN = 5;

/**
 * "Popular:" and a handful of tilted category chips under the hero search (spec 5.2). They are
 * the shop's own biggest categories (categories is the answer of GET /categories), and a click
 * opens the shop on that category. Categories with no books are never shown.
 */
export default function PopularChips({ categories = [] }) {
    const navigate = useNavigate();
    const popular = [...categories]
        .filter(({ count }) => count > 0)
        .sort((a, b) => b.count - a.count)
        .slice(0, SHOWN);
    if (popular.length === 0) return null;

    return (
        <div role="group" aria-label="Popular categories" className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <span className="font-mono text-[13px] font-bold uppercase leading-[normal] tracking-[.06em] text-mute lt700:basis-full">Popular:</span>
            {popular.map(({ category }) => (
                <Chip key={category} onClick={() => navigate(`/shop?${withShopParams(new URLSearchParams(), { category })}`)}>
                    {category}
                </Chip>
            ))}
        </div>
    );
}