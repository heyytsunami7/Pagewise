import { useEffect, useId, useState } from "react";
import { useSuggestions } from "@/hooks/useSuggestions";
import { cn } from "@/lib/utils";

/**
 * A search box with a dropdown of matching book titles, shared by the navbar and the hero.
 * It follows the standard "combobox" pattern, so it works with a keyboard and a screen reader:
 * Down and Up move through the titles, Enter opens the highlighted book (or searches, if none is
 * highlighted), Escape closes the list, and a click on a title opens that book.
 *   <SuggestSearch value={q} onChange={setQ} onSearch={(q) => ...} onPick={(book) => ...} ...look />
 * The look comes from the caller: className (outer box), formClassName, inputClassName, listClassName,
 * `leading` (before the input) and children (after it, such as the Search button). formRef is for
 * code that needs the form itself.
 */
export default function SuggestSearch({
    value,
    onChange,
    onSearch,
    onPick,
    label,
    placeholder,
    className,
    formClassName,
    inputClassName,
    listClassName,
    formRef,
    leading,
    children,
}) {
    const listId = useId();
    const suggestions = useSuggestions(value);
    const [focused, setFocused] = useState(false);
    const [dismissed, setDismissed] = useState(false); // closed with Escape or after choosing, until the next keystroke
    const [active, setActive] = useState(-1);
    const open = focused && !dismissed && suggestions.length > 0;

    // a new list starts with nothing highlighted
    const key = suggestions.map((suggestion) => suggestion._id).join(",");
    useEffect(() => setActive(-1), [key]);

    const pick = (suggestion) => {
        setDismissed(true);
        setActive(-1);
        onPick?.(suggestion);
    };

    const onKeyDown = (event) => {
        if (event.key === "Escape" && open) {
            event.preventDefault(); // a search box would otherwise clear itself
            setDismissed(true);
            setActive(-1);
        } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            if (suggestions.length === 0) return;
            event.preventDefault();
            if (!open) return setDismissed(false);
            const step = event.key === "ArrowDown" ? 1 : -1;
            setActive((current) => (current === -1 ? (step === 1 ? 0 : suggestions.length - 1) : (current + step + suggestions.length) % suggestions.length));
        } else if (event.key === "Enter" && open && active >= 0) {
            event.preventDefault();
            pick(suggestions[active]);
        }
    };

    return (
        <div className={cn("relative", className)}>
            <form
                ref={formRef}
                role="search"
                onSubmit={(event) => {
                    event.preventDefault();
                    setDismissed(true);
                    onSearch?.(value.trim());
                }}
                className={formClassName}
            >
                {leading}
                <input
                    type="search"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={open}
                    aria-controls={open ? listId : undefined}
                    aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
                    autoComplete="off"
                    value={value}
                    onChange={(event) => {
                        setDismissed(false);
                        onChange(event.target.value);
                    }}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    onKeyDown={onKeyDown}
                    placeholder={placeholder}
                    aria-label={label}
                    maxLength={100}
                    className={inputClassName}
                />
                {children}
            </form>
            {open && (
                <ul
                    id={listId}
                    role="listbox"
                    aria-label="Suggested books"
                    className={cn("absolute left-0 right-0 top-[calc(100%+8px)] z-40 max-h-[320px] overflow-auto border-2.5 border-ink bg-card py-1 text-left shadow-hard-sm", listClassName)}
                >
                    {suggestions.map((suggestion, i) => (
                        <li
                            key={suggestion._id}
                            id={`${listId}-${i}`}
                            role="option"
                            aria-selected={i === active}
                            // keep the focus in the box while the mouse goes down on a title
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => pick(suggestion)}
                            onMouseEnter={() => setActive(i)}
                            className="cursor-pointer truncate px-4 py-2.5 font-sans text-[15px] leading-[normal] text-ink aria-selected:bg-acc aria-selected:text-k"
                        >
                            {suggestion.title}
                        </li>
                    ))}
                </ul>
            )}
            <span role="status" className="sr-only">
                {open ? `${suggestions.length} ${suggestions.length === 1 ? "suggestion" : "suggestions"}` : ""}
            </span>
        </div>
    );
}