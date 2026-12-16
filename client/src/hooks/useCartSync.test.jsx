// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, cleanup, act } from "@testing-library/react";

// The real auth store starts Firebase; the hook only reads who is logged in.
const auth = vi.hoisted(() => ({ uid: null, listeners: new Set() }));
vi.mock("@/store/authStore", async () => {
    const { useState, useEffect } = await import("react");
    return {
        // re-renders when auth changes, like a zustand hook does
        useAuthStore: (select) => {
            const [, force] = useState(0);
            useEffect(() => {
                const listener = () => force((n) => n + 1);
                auth.listeners.add(listener);
                return () => auth.listeners.delete(listener);
            }, []);
            return select({ user: auth.uid ? { uid: auth.uid } : null });
        },
    };
});
const cart = vi.hoisted(() => ({ load: vi.fn(), reset: vi.fn() }));
vi.mock("@/store/cartStore", () => ({ useCartStore: { getState: () => cart } }));
import { useCartSync } from "./useCartSync";

function Probe() {
    useCartSync();
    return null;
}
const logInAs = (uid) => {
    auth.uid = uid;
    act(() => auth.listeners.forEach((listener) => listener()));
};

beforeEach(() => {
    auth.uid = null;
    auth.listeners.clear();
    cart.load.mockReset();
    cart.reset.mockReset();
});
afterEach(cleanup);

describe("useCartSync", () => {
    it("empties the cart when nobody is logged in", () => {
        render(<Probe />);
        expect(cart.reset).toHaveBeenCalledTimes(1);
        expect(cart.load).not.toHaveBeenCalled();
    });

    it("loads the cart when the page opens with someone logged in", () => {
        auth.uid = "u1";
        render(<Probe />);
        expect(cart.load).toHaveBeenCalledTimes(1);
        expect(cart.reset).not.toHaveBeenCalled();
    });

    it("loads after login, and empties after logout", () => {
        render(<Probe />);
        logInAs("u1");
        expect(cart.load).toHaveBeenCalledTimes(1);
        logInAs(null);
        expect(cart.reset).toHaveBeenCalledTimes(2);
    });

    it("loads again when a different user logs in", () => {
        auth.uid = "u1";
        render(<Probe />);
        logInAs("u2");
        expect(cart.load).toHaveBeenCalledTimes(2);
    });
});