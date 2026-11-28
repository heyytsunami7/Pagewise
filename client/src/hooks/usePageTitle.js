import { useEffect } from "react";

// usePageTitle("Shop") sets the tab title to "Shop | Pagewise"; no title gives "Pagewise".
export function usePageTitle(title) {
    useEffect(() => {
        document.title = title ? `${title} | Pagewise` : "Pagewise";
    }, [title]);
}