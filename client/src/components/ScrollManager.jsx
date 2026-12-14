import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// How long to keep looking for a section that is still being drawn, in 100ms tries.
const TRIES = 20;

/**
 * Puts the page at the right place after every navigation. Put it once, in the app layout.
 *   /shop              -> back to the top (React Router keeps the old scroll position otherwise)
 *   /#best             -> glides to the section with that id, e.g. from a navbar menu link
 * A change of the query alone (the shop's filters) does not move the page. Visitors who prefer
 * less motion jump instead of gliding.
 */
export default function ScrollManager() {
    const { pathname, hash } = useLocation();

    useEffect(() => {
        if (!hash) {
            window.scrollTo({ top: 0 });
            return undefined;
        }
        const behavior = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
        const id = decodeURIComponent(hash.slice(1));
        let tries = 0;
        let timer;
        // the section may not be on the page yet, because the page itself has only just arrived
        const find = () => {
            const section = document.getElementById(id);
            if (section) section.scrollIntoView({ behavior });
            else if (tries++ < TRIES) timer = setTimeout(find, 100);
        };
        find();
        return () => clearTimeout(timer);
    }, [pathname, hash]);

    return null;
}