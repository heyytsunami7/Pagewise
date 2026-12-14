import { useDebounce } from "@/hooks/useDebounce";
import { useFetch } from "@/hooks/useFetch";

const MIN_LENGTH = 2; // the server answers nothing for shorter text
const DELAY = 250; // wait for the visitor to pause typing

/**
 * Title suggestions for a search box (GET /books/suggest). Pass the text as it is typed:
 *   const suggestions = useSuggestions(query);   // [{ _id, title, coverUrl }, ...]
 * It waits for a short pause in typing before asking, asks for nothing under 2 characters, and
 * gives an empty list as soon as the text gets shorter than that.
 */
export function useSuggestions(query) {
    const text = query.trim();
    const settled = useDebounce(text, DELAY);
    const asking = settled.length >= MIN_LENGTH;
    const { data } = useFetch(asking ? "/books/suggest" : null, { q: settled });
    return text.length >= MIN_LENGTH && asking ? (data?.suggestions ?? []) : [];
}