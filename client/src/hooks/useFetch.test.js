// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";

vi.mock("../api/client", () => ({ apiFetch: vi.fn() }));
import { apiFetch } from "../api/client";
import { useFetch } from "./useFetch";

// A promise the test settles by hand, to control which request answers first.
function deferred() {
    let resolve;
    let reject;
    const promise = new Promise((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
}

beforeEach(() => {
    apiFetch.mockReset();
});

describe("useFetch", () => {
    it("starts loading, then returns the data", async () => {
        apiFetch.mockResolvedValue({ books: [1, 2] });

        const { result } = renderHook(() => useFetch("/books", { page: 1 }));
        expect(result.current).toMatchObject({ data: null, error: null, loading: true });

        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(result.current.data).toEqual({ books: [1, 2] });
        expect(apiFetch).toHaveBeenCalledWith(
            "/books",
            expect.objectContaining({ query: { page: 1 }, signal: expect.any(AbortSignal) }),
        );
    });

    it("returns the error and stops loading when the request fails", async () => {
        const failure = new Error("boom");
        apiFetch.mockRejectedValue(failure);

        const { result } = renderHook(() => useFetch("/books"));

        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(result.current.error).toBe(failure);
        expect(result.current.data).toBeNull();
    });

    it("does not fetch when the path is null", () => {
        const { result } = renderHook(() => useFetch(null));

        expect(apiFetch).not.toHaveBeenCalled();
        expect(result.current).toMatchObject({ data: null, error: null, loading: false });
    });

    it("fetches again when the query changes, but not for an equal new object", async () => {
        apiFetch.mockResolvedValue({});
        const { rerender } = renderHook(({ query }) => useFetch("/books", query), {
            initialProps: { query: { page: 1 } },
        });
        await waitFor(() => expect(apiFetch).toHaveBeenCalledTimes(1));

        rerender({ query: { page: 1 } });
        expect(apiFetch).toHaveBeenCalledTimes(1);

        rerender({ query: { page: 2 } });
        await waitFor(() => expect(apiFetch).toHaveBeenCalledTimes(2));
    });

    it("ignores a slow answer that arrives after a newer request", async () => {
        const slow = deferred();
        const fast = deferred();
        apiFetch.mockReturnValueOnce(slow.promise).mockReturnValueOnce(fast.promise);

        const { result, rerender } = renderHook(({ page }) => useFetch("/books", { page }), {
            initialProps: { page: 1 },
        });
        rerender({ page: 2 });

        await act(async () => fast.resolve({ page: 2 }));
        await act(async () => slow.resolve({ page: 1 }));

        expect(result.current.data).toEqual({ page: 2 });
        expect(result.current.loading).toBe(false);
    });

    it("cancels the request it replaces", () => {
        apiFetch.mockReturnValue(new Promise(() => { }));

        const { rerender } = renderHook(({ page }) => useFetch("/books", { page }), {
            initialProps: { page: 1 },
        });
        const firstSignal = apiFetch.mock.calls[0][1].signal;
        expect(firstSignal.aborted).toBe(false);

        rerender({ page: 2 });

        expect(firstSignal.aborted).toBe(true);
    });

    it("ignores an answer that arrives after the component is gone", async () => {
        const late = deferred();
        apiFetch.mockReturnValue(late.promise);

        const { result, unmount } = renderHook(() => useFetch("/books"));
        unmount();
        await act(async () => late.resolve({ books: [] }));

        expect(result.current.data).toBeNull();
    });

    it("refetch asks again and keeps the old data while loading", async () => {
        const second = deferred();
        apiFetch.mockResolvedValueOnce({ n: 1 }).mockReturnValueOnce(second.promise);

        const { result } = renderHook(() => useFetch("/books"));
        await waitFor(() => expect(result.current.data).toEqual({ n: 1 }));

        act(() => result.current.refetch());
        await waitFor(() => expect(result.current.loading).toBe(true));
        expect(result.current.data).toEqual({ n: 1 });

        await act(async () => second.resolve({ n: 2 }));
        expect(result.current).toMatchObject({ data: { n: 2 }, loading: false });
        expect(apiFetch).toHaveBeenCalledTimes(2);
    });
});