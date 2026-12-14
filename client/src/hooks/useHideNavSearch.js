import { useEffect } from "react";

/**
 * Hides the navbar's search box while another search bar (the hero's) is on screen, so there are
 * never two side by side (spec 5.1). Give it a ref to the big search bar:
 *   const form = useRef(null);  useHideNavSearch(form);
 * It puts the class "hs-on" on <html> while the bar is in view (counting from just under the
 * 70px navbar), and the navbar fades its search box out whenever that class is there.
 * Browsers without IntersectionObserver simply keep both visible.
 */
export function useHideNavSearch(ref) {
    useEffect(() => {
        const element = ref.current;
        if (!element || typeof IntersectionObserver === "undefined") return undefined;
        const root = document.documentElement;
        const observer = new IntersectionObserver(([entry]) => root.classList.toggle("hs-on", entry.isIntersecting), {
            rootMargin: "-70px 0px 0px 0px",
        });
        observer.observe(element);
        return () => {
            observer.disconnect();
            root.classList.remove("hs-on");
        };
    }, [ref]);
}