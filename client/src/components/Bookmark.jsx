import { useEffect, useRef, useState } from "react";
import { scrollProgress } from "@/utils/scrollProgress";

// How much of the ribbon peeks out at the top of the page.
const PEEK = 34;

/**
 * The bookmark ribbon fixed to the right edge (spec 5.16). At the top of the page only its tip
 * shows; it slides down as you scroll and is fully out at the end of the page. A click scrolls to
 * the top, and its label says how far you have read.
 * Put it once, in the app layout.
 */
export default function Bookmark() {
    const ribbon = useRef(null);
    const [percent, setPercent] = useState(0);

    useEffect(() => {
        const el = ribbon.current;
        const calm = matchMedia("(prefers-reduced-motion: reduce)");
        let target = 0; // where the reader is
        let shown = 0; // where the ribbon is: it eases towards the target
        let frame = 0;

        const place = (value) => {
            el.style.transform = `translateY(${(-(el.offsetHeight - PEEK) * (1 - value)).toFixed(2)}px)`;
        };
        const glide = () => {
            frame = 0;
            shown += (target - shown) * 0.14;
            place(shown);
            if (Math.abs(target - shown) > 0.001) frame = requestAnimationFrame(glide);
        };
        const update = () => {
            target = scrollProgress(window.scrollY, document.documentElement.scrollHeight, window.innerHeight);
            setPercent(Math.round(target * 100));
            if (calm.matches) {
                shown = target;
                place(target);
            } else if (!frame) {
                frame = requestAnimationFrame(glide);
            }
        };

        update();
        window.addEventListener("scroll", update, { passive: true });
        window.addEventListener("resize", update);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", update);
            window.removeEventListener("resize", update);
        };
    }, []);

    const toTop = () =>
        window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

    return (
        <button
            ref={ribbon}
            type="button"
            onClick={toTop}
            aria-label={`Back to top. ${percent}% of the page read`}
            className="bookmark"
        >
            <i aria-hidden="true" />
        </button>
    );
}