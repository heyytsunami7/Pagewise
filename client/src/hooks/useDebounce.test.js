// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useDebounce } from "./useDebounce";

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    vi.useRealTimers();
});

const wait = (ms) => act(() => vi.advanceTimersByTime(ms));

describe("useDebounce", () => {
    it("returns the first value immediately", () => {
        const { result } = renderHook(() => useDebounce("a", 300));
        expect(result.current).toBe("a");
    });

    it("updates only after the delay has passed", () => {
        const { result, rerender } = renderHook(({ value }) => useDebounce(value, 300), {
            initialProps: { value: "a" },
        });

        rerender({ value: "b" });
        wait(299);
        expect(result.current).toBe("a");

        wait(1);
        expect(result.current).toBe("b");
    });

    it("restarts the wait on every change and keeps only the last value", () => {
        const { result, rerender } = renderHook(({ value }) => useDebounce(value, 300), {
            initialProps: { value: "a" },
        });

        rerender({ value: "b" });
        wait(200);
        rerender({ value: "c" });
        wait(200);
        expect(result.current).toBe("a");

        wait(100);
        expect(result.current).toBe("c");
    });

    it("uses 300 ms when no delay is given", () => {
        const { result, rerender } = renderHook(({ value }) => useDebounce(value), {
            initialProps: { value: "a" },
        });

        rerender({ value: "b" });
        wait(299);
        expect(result.current).toBe("a");
        wait(1);
        expect(result.current).toBe("b");
    });
});