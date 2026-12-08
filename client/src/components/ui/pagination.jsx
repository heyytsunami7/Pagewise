import { Button } from "@/components/ui/button";
import Chip from "@/components/ui/chip";
import { pageItems } from "@/utils/pageItems";
import { cn } from "@/lib/utils";

// Page buttons for a long list: Prev, a few numbers with gaps, Next. page starts at 1.
//   <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />
// Shows nothing when there is only one page.
export default function Pagination({ page, totalPages, onChange, className }) {
    if (totalPages <= 1) return null;

    return (
        <nav aria-label="Pagination" className={cn("flex flex-wrap items-center justify-center gap-2.5", className)}>
            <Button variant="small" aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)}>
                ← Prev
            </Button>
            {pageItems(page, totalPages).map((item, i) =>
                item === "gap" ? (
                    <span key={`gap-${i}`} aria-hidden="true" className="px-1 font-mono text-sm text-mute">
                        …
                    </span>
                ) : (
                    <Chip
                        key={item}
                        variant="tab"
                        aria-label={`Page ${item}`}
                        aria-current={item === page ? "page" : undefined}
                        onClick={() => onChange(item)}
                        className={cn(
                            "min-w-[44px] px-3",
                            "aria-[current=page]:bg-ink aria-[current=page]:text-paper aria-[current=page]:shadow-[3px_3px_0_rgb(var(--acc))]",
                            "dark:aria-[current=page]:border-pri dark:aria-[current=page]:bg-pri dark:aria-[current=page]:text-k",
                        )}
                    >
                        {item}
                    </Chip>
                ),
            )}
            <Button variant="small" aria-label="Next page" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
                Next →
            </Button>
        </nav>
    );
}