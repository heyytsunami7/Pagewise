import { describe, it, expect, beforeEach } from "vitest";
import { useCartDrawer } from "./cartDrawerStore";

beforeEach(() => useCartDrawer.setState({ open: false }));

describe("cart drawer store", () => {
    it("is closed to begin with, opens with show and closes with hide", () => {
        expect(useCartDrawer.getState().open).toBe(false);
        useCartDrawer.getState().show();
        expect(useCartDrawer.getState().open).toBe(true);
        useCartDrawer.getState().hide();
        expect(useCartDrawer.getState().open).toBe(false);
    });

    it("showing twice leaves it open", () => {
        useCartDrawer.getState().show();
        useCartDrawer.getState().show();
        expect(useCartDrawer.getState().open).toBe(true);
    });
});