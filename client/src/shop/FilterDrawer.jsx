import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import ShopFilters from "@/shop/ShopFilters";

/**
 * The shop's filters on a phone: a "Filters" button (with how many are on) that opens a drawer
 * from the right holding the same controls, one under another. Filters apply as they are
 * chosen, so "Show N books" only closes the drawer. It uses the browser's own <dialog>, which
 * traps the focus, closes on Escape and gives the focus back to the button.
 *   <FilterDrawer state={state} onChange={change} total={data?.total} />
 * It is only visible on screens under 700px wide; the bar takes over above that.
 */
export default function FilterDrawer({ state, onChange, total }) {
    const dialog = useRef(null);
    const [open, setOpen] = useState(false);
    const active = (state.category ? 1 : 0) + (state.inStock ? 1 : 0) + (state.sort ? 1 : 0);

    useEffect(() => {
        const element = dialog.current;
        if (open && !element.open) {
            if (element.showModal) element.showModal();
            else element.setAttribute("open", ""); // very old browsers: shown, but not modal
        } else if (!open && element.open) {
            if (element.close) element.close();
            else element.removeAttribute("open");
        }
    }, [open]);

    const done = total === undefined ? "Show books" : `Show ${total} ${total === 1 ? "book" : "books"}`;

    return (
        <div className="mb-6 hidden lt700:block">
            <Button variant="small" aria-haspopup="dialog" onClick={() => setOpen(true)} className="flex items-center gap-2">
                Filters
                {active > 0 && (
                    <span aria-label={`${active} on`} className="rounded-pill bg-ink px-2 py-px font-mono text-xs leading-[normal] text-paper">
                        {active}
                    </span>
                )}
            </Button>
            <dialog
                ref={dialog}
                aria-labelledby="filters-title"
                onClose={() => setOpen(false)}
                // a click on the dark backdrop lands on the dialog element itself
                onClick={(event) => event.target === event.currentTarget && setOpen(false)}
                className="m-0 ml-auto h-full max-h-none w-[min(380px,100vw)] max-w-none border-0 border-l-2.5 border-ink bg-paper p-0 text-ink backdrop:bg-black/60"
            >
                {open && (
                    <div className="flex h-full flex-col">
                        <div className="flex items-center justify-between border-b-2.5 border-ink px-5 py-4">
                            <h2 id="filters-title" className="font-display text-2xl font-black leading-[normal]">
                                Filters
                            </h2>
                            <button
                                type="button"
                                aria-label="Close filters"
                                onClick={() => setOpen(false)}
                                className="grid h-10 w-10 place-items-center rounded-full border-2.5 border-ink font-display text-lg font-extrabold leading-none transition-colors hover:bg-acc hover:text-k"
                            >
                                &times;
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-5">
                            <ShopFilters state={state} onChange={onChange} stacked />
                        </div>
                        <div className="flex gap-3 border-t-2.5 border-ink p-5">
                            <Button variant="small" disabled={active === 0} onClick={() => onChange({ category: "", inStock: false, sort: "" })}>
                                Clear all
                            </Button>
                            <Button onClick={() => setOpen(false)} className="flex-1">
                                {done}
                            </Button>
                        </div>
                    </div>
                )}
            </dialog>
        </div>
    );
}