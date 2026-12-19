import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("./client", () => ({ apiFetch: vi.fn() }));
import { apiFetch } from "./client";
import { setOrderStatus } from "./adminOrders";

beforeEach(() => apiFetch.mockReset());

describe("setOrderStatus", () => {
    it("sends the new status to the order, and resolves with the order", async () => {
        apiFetch.mockResolvedValue({ order: { orderNumber: "BS-1A2B3C4D", status: "shipped" } });
        await expect(setOrderStatus("BS-1A2B3C4D", "shipped")).resolves.toEqual({ orderNumber: "BS-1A2B3C4D", status: "shipped" });
        expect(apiFetch).toHaveBeenCalledWith("/admin/orders/BS-1A2B3C4D", { method: "PATCH", body: { status: "shipped" } });
    });

    it("makes the order number safe to put in a path", async () => {
        apiFetch.mockResolvedValue({ order: {} });
        await setOrderStatus("a/b", "delivered");
        expect(apiFetch.mock.calls[0][0]).toBe("/admin/orders/a%2Fb");
    });
});