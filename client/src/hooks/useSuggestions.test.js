// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useSuggestions } from "./useSuggestions";

const fetched = vi.hoisted(() => ({ calls: [], data: null }));
vi.mock("@/hooks/useFetch", () => ({
    useFetch: (path, query) => {
        fetched.calls.push({ path, query });
        return { data: path ? fetched.data : null };
    },
}));

const SUGGESTIONS = [{ _id: "a1", title: "Hamlet" }, { _id: "a2", title: "Hamnet" }];
const last = () => fetched.calls[fetched.calls.length - 1];

beforeEach(() => {
    vi.useFakeTimers();
    fetched.calls = [];
    fetched.data = { suggestions: SUGGESTIONS };
});
afterEach(() => vi.useRealTimers());

const type = (hook, text) => {
    hook.rerender({ text });
    act(() => vi.advanceTimersByTime(300));
};
const setup = (text = "") => renderHook(({ text: value }) => useSuggestions(value), { initialProps: { text } });

describe("useSuggestions", () => {
    it("asks for nothing, and gives nothing, for under 2 characters", () => {
        const hook = setup("");
        expect(last().path).toBeNull();
        type(hook, "h");
        expect(last().path).toBeNull();
        expect(hook.result.current).toEqual([]);
    });

    it("waits for a pause in typing before asking", () => {
        const hook = setup("");
        hook.rerender({ text: "ham" });
        expect(last().path).toBeNull(); // not yet
        act(() => vi.advanceTimersByTime(300));
        expect(last()).toEqual({ path: "/books/suggest", query: { q: "ham" } });
    });

    it("gives the titles the server found", () => {
        const hook = setup("");
        type(hook, "ham");
        expect(hook.result.current).toEqual(SUGGESTIONS);
    });

    it("trims the text before asking", () => {
        const hook = setup("");
        type(hook, "  ham  ");
        expect(last().query).toEqual({ q: "ham" });
    });

    it("empties the list at once when the text is cut back under 2 characters", () => {
        const hook = setup("");
        type(hook, "ham");
        expect(hook.result.current).toHaveLength(2);
        hook.rerender({ text: "h" }); // before the pause is over
        expect(hook.result.current).toEqual([]);
    });

    it("gives an empty list while there is no answer yet", () => {
        fetched.data = null;
        const hook = setup("");
        type(hook, "ham");
        expect(hook.result.current).toEqual([]);
    });
}); 