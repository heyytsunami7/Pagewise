// @vitest-environment jsdom
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";

const toasts = vi.hoisted(() => Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }));
vi.mock("react-hot-toast", () => ({ default: toasts }));
vi.mock("@/api/cart", () => ({ getCart: vi.fn(), addToCart: vi.fn(), setCartQty: vi.fn(), removeFromCart: vi.fn(), clearCart: vi.fn() }));
import { getCart, setCartQty, removeFromCart } from "@/api/cart";
import { useCartDrawer } from "@/store/cartDrawerStore";
import { useCartStore } from "@/store/cartStore";
import CartDrawer from "./CartDrawer";

// jsdom has no <dialog> behaviour, so the test plays the browser's part.
beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function showModal() {
        this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function close() {
        this.removeAttribute("open");
        this.dispatchEvent(new Event("close"));
    };
});

const line = (n, over = {}) => ({
    bookId: `b${n}`,
    qty: 1,
    unavailable: false,
    availableQty: 12,
    lineTotalPaise: 44900,
    book: { _id: `b${n}`, title: `Book ${n}`, authors: ["An Author"], pricePaise: 44900, stock: 12 },
    ...over,
});
const totals = { itemCount: 0, subtotalPaise: 0, shippingPaise: 0, totalPaise: 0, freeShippingRemainingPaise: 0 };
const cart = (...items) => ({ items, totals });

const show = (items = [line(1), line(2, { qty: 2, lineTotalPaise: 89800 })]) => {
    useCartStore.setState({ items, totals });
    const view = render(
        <MemoryRouter>
            <CartDrawer />
        </MemoryRouter>,
    );
    useCartDrawer.getState().show();
    return view;
};
const dialog = () => document.querySelector("dialog");

beforeEach(() => {
    [getCart, setCartQty, removeFromCart].forEach((fn) => fn.mockReset());
    toasts.error.mockReset();
    useCartStore.getState().reset();
    useCartDrawer.setState({ open: false });
});
afterEach(cleanup);

describe("CartDrawer", () => {
    it("is closed, and shows nothing, until the cart button opens it", () => {
        useCartStore.setState({ items: [line(1)], totals });
        render(
            <MemoryRouter>
                <CartDrawer />
            </MemoryRouter>,
        );
        expect(dialog().open).toBe(false);
        expect(screen.queryByText("Book 1")).toBeNull();
        useCartDrawer.getState().show();
    });

    it("opens as a modal dialog titled Your cart, with the torn edge", async () => {
        show();
        await waitFor(() => expect(dialog().open).toBe(true));
        expect(screen.getByRole("heading", { name: "Your cart" })).toBeTruthy();
        expect(dialog().getAttribute("aria-labelledby")).toBe("cart-title");
        expect(dialog().style.clipPath).toContain("polygon(");
    });

    it("is a receipt: PAGEWISE, the time, and one line per book with its price", async () => {
        show();
        const receipt = await screen.findByRole("region", { name: "Receipt" });
        expect(within(receipt).getByText("PAGEWISE")).toBeTruthy();
        expect(within(receipt).getByText(/\d{4},/)).toBeTruthy();
        const lines = within(receipt).getAllByRole("listitem");
        expect(lines).toHaveLength(2);
        expect(within(lines[0]).getByText("Book 1", { selector: "b" })).toBeTruthy();
        expect(within(lines[0]).getByText("₹449")).toBeTruthy();
        expect(within(lines[1]).getByText("Book 2", { selector: "b" })).toBeTruthy();
        expect(within(lines[1]).getByText("₹898")).toBeTruthy();
        expect(within(lines[1]).getByText("2")).toBeTruthy();
    });

    it("ends with a barcode made from the cart, and a thank you", async () => {
        show();
        const receipt = await screen.findByRole("region", { name: "Receipt" });
        expect(within(receipt).getByText(/^\d{4} \d{4}$/)).toBeTruthy();
        expect(within(receipt).getByText("Thank you for reading.")).toBeTruthy();
    });
    it("has a Place order button that closes the drawer and goes to checkout", async () => {
        useCartStore.setState({ items: [line(1)], totals: { ...totals, itemCount: 1, subtotalPaise: 44900, totalPaise: 49800 } });
        render(
            <MemoryRouter initialEntries={["/shop"]}>
                <CartDrawer />
                <Routes>
                    <Route path="/shop" element={<p>shop page</p>} />
                    <Route path="/checkout" element={<p>checkout page</p>} />
                </Routes>
            </MemoryRouter>,
        );
        useCartDrawer.getState().show();
        fireEvent.click(await screen.findByRole("link", { name: "Place order" }));
        expect(await screen.findByText("checkout page")).toBeTruthy();
        expect(useCartDrawer.getState().open).toBe(false);
    });

    it("locks Place order when nothing in the cart can be bought, and has none for an empty cart", async () => {
        show([line(1, { unavailable: true, availableQty: 0, lineTotalPaise: 0 })]);
        expect((await screen.findByRole("button", { name: "Place order" })).disabled).toBe(true);
        expect(screen.queryByRole("link", { name: "Place order" })).toBeNull();
        cleanup();
        show([]);
        await screen.findByText("Your cart is empty. Add a book to get started.");
        expect(screen.queryByText("Place order")).toBeNull();
    });
    it("shows the totals from the server under the lines", async () => {
        useCartStore.setState({ items: [line(1)], totals: { itemCount: 1, subtotalPaise: 44900, shippingPaise: 4900, totalPaise: 49800, freeShippingRemainingPaise: 55000 } });
        render(
            <MemoryRouter>
                <CartDrawer />
            </MemoryRouter>,
        );
        useCartDrawer.getState().show();
        const receipt = await screen.findByRole("region", { name: "Receipt" });
        expect(within(receipt).getByText("Total").parentElement.textContent).toBe("Total₹498");
        expect(within(receipt).getByText("Add ₹550 more for free shipping")).toBeTruthy();
    });

    it("the + button sets one more copy", async () => {
        setCartQty.mockResolvedValue(cart(line(1, { qty: 2 })));
        show([line(1)]);
        fireEvent.click(await screen.findByRole("button", { name: "Add one Book 1" }));
        await waitFor(() => expect(setCartQty).toHaveBeenCalledWith("b1", 2));
    });

    it("the − button sets one fewer copy, and at one copy it removes the book", async () => {
        setCartQty.mockResolvedValue(cart(line(1, { qty: 1 })));
        show([line(1, { qty: 3 })]);
        fireEvent.click(await screen.findByRole("button", { name: "Remove one Book 1" }));
        await waitFor(() => expect(setCartQty).toHaveBeenCalledWith("b1", 2));

        cleanup();
        removeFromCart.mockResolvedValue(cart());
        show([line(1, { qty: 1 })]);
        fireEvent.click(await screen.findByRole("button", { name: "Remove one Book 1" }));
        await waitFor(() => expect(removeFromCart).toHaveBeenCalledWith("b1"));
    });

    it("stops + at the limit: 10, or what the shelf holds", async () => {
        show([line(1, { qty: 3, availableQty: 3 }), line(2, { qty: 10, availableQty: 50 })]);
        expect((await screen.findByRole("button", { name: "Add one Book 1" })).disabled).toBe(true);
        expect(screen.getByRole("button", { name: "Add one Book 2" }).disabled).toBe(true);
    });

    it("updates the lines when the server answers", async () => {
        setCartQty.mockResolvedValue(cart(line(1, { qty: 2, lineTotalPaise: 89800 })));
        show([line(1)]);
        fireEvent.click(await screen.findByRole("button", { name: "Add one Book 1" }));
        expect(await screen.findByText("₹898")).toBeTruthy();
    });

    it("says how many are left when the cart holds more than the shelf does", async () => {
        show([line(1, { qty: 5, availableQty: 2, lineTotalPaise: 89800 })]);
        expect(await screen.findByText("Only 2 left")).toBeTruthy();
    });

    it("shows a book that is no longer sold without a stepper, and lets it be removed", async () => {
        removeFromCart.mockResolvedValue(cart());
        show([line(1, { unavailable: true, availableQty: 0, lineTotalPaise: 0 }), line(2, { book: null, unavailable: true, availableQty: 0, lineTotalPaise: 0 })]);
        expect(await screen.findAllByText("No longer available")).toHaveLength(2);
        expect(screen.queryByRole("button", { name: /Add one/ })).toBeNull();
        expect(screen.getByText("A book that is no longer sold")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Remove Book 1" }));
        await waitFor(() => expect(removeFromCart).toHaveBeenCalledWith("b1"));
    });

    it("shows the server's message and reloads the cart when a change is refused", async () => {
        setCartQty.mockRejectedValue(new Error("Only 3 in stock"));
        getCart.mockResolvedValue(cart(line(1, { availableQty: 3 })));
        show([line(1)]);
        fireEvent.click(await screen.findByRole("button", { name: "Add one Book 1" }));
        await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("Only 3 in stock"));
        await waitFor(() => expect(getCart).toHaveBeenCalled());
    });

    it("says the cart is empty, with a way to the shop that closes the drawer", async () => {
        show([]);
        expect(await screen.findByText("Your cart is empty. Add a book to get started.")).toBeTruthy();
        expect(screen.queryByRole("region", { name: "Receipt" })).toBeNull();
        fireEvent.click(screen.getByRole("link", { name: "Browse the shop" }));
        await waitFor(() => expect(dialog().open).toBe(false));
        expect(useCartDrawer.getState().open).toBe(false);
    });

    it("closes with the Close button, and with a click on the backdrop", async () => {
        show();
        await waitFor(() => expect(dialog().open).toBe(true));
        fireEvent.click(screen.getByRole("button", { name: "Close" }));
        await waitFor(() => expect(dialog().open).toBe(false));
        expect(useCartDrawer.getState().open).toBe(false);

        useCartDrawer.getState().show();
        await waitFor(() => expect(dialog().open).toBe(true));
        fireEvent.click(dialog());
        await waitFor(() => expect(dialog().open).toBe(false));
    });

    it("a click inside the drawer does not close it", async () => {
        show();
        await screen.findByRole("region", { name: "Receipt" });
        fireEvent.click(screen.getByRole("heading", { name: "Your cart" }));
        expect(dialog().open).toBe(true);
    });

    it("knows it is closed when the browser closes it (Escape)", async () => {
        show();
        await waitFor(() => expect(dialog().open).toBe(true));
        dialog().close();
        await waitFor(() => expect(useCartDrawer.getState().open).toBe(false));
    });
});