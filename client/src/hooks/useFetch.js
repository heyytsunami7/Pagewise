import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../api/client";

/**
 * const { data, error, loading, refetch } = useFetch("/books", { page: 2 });
 * Fetches again whenever the path or query changes, cancels the request it replaces, and
 * ignores any answer that arrives late. The previous data stays visible while loading.
 * Pass null as the path to skip fetching (for example, until the user is logged in).
 */
export function useFetch(path, query) {
    const [state, setState] = useState({ data: null, error: null, loading: path !== null });
    const [reloads, setReloads] = useState(0);
    const queryKey = JSON.stringify(query ?? {});

    useEffect(() => {
        if (path === null) {
            setState({ data: null, error: null, loading: false });
            return undefined;
        }
        const controller = new AbortController();
        setState((current) => ({ ...current, error: null, loading: true }));
        apiFetch(path, { query: JSON.parse(queryKey), signal: controller.signal })
            .then((data) => {
                if (!controller.signal.aborted) setState({ data, error: null, loading: false });
            })
            .catch((error) => {
                if (controller.signal.aborted) return;
                setState((current) => ({ ...current, error, loading: false }));
            });
        return () => controller.abort();
    }, [path, queryKey, reloads]);

    const refetch = useCallback(() => setReloads((count) => count + 1), []);
    return { ...state, refetch };
}