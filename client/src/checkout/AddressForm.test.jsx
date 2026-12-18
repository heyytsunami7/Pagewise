// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";

const toasts = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("react-hot-toast", () => ({ default: toasts }));
import AddressForm from "./AddressForm";

let onSubmit;
const show = (props) => render(<AddressForm submitLabel="Pay ₹499" onSubmit={onSubmit} {...props} />);
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const fill = () => {
    type("Full name", "Asha Rao");
    type("Mobile number", "98765 43210");
    type("Address", "12 Library Lane");
    type("City", "Pune");
    type("State", "Maharashtra");
    type("PIN code", "411001");
};
const submit = () => fireEvent.click(screen.getByRole("button", { name: /Pay ₹499|Please wait/ }));

beforeEach(() => {
    onSubmit = vi.fn().mockResolvedValue(undefined);
    toasts.error.mockReset();
});
afterEach(cleanup);

describe("AddressForm", () => {
    it("has a labelled box for every part of the address, with the browser's autofill hints", () => {
        show();
        const hints = { "Full name": "name", "Mobile number": "tel", Address: "address-line1", "Address line 2": "address-line2", City: "address-level2", State: "address-level1", "PIN code": "postal-code" };
        for (const [label, hint] of Object.entries(hints)) expect(screen.getByLabelText(label).getAttribute("autocomplete")).toBe(hint);
    });

    it("sends the cleaned address when everything is filled in", async () => {
        show();
        fill();
        submit();
        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
        expect(onSubmit).toHaveBeenCalledWith({ name: "Asha Rao", phone: "9876543210", line1: "12 Library Lane", line2: undefined, city: "Pune", state: "Maharashtra", pincode: "411001" });
    });

    it("shows a message under each empty box and sends nothing, with the first bad box focused", () => {
        show();
        submit();
        expect(onSubmit).not.toHaveBeenCalled();
        expect(screen.getByText("Enter your name")).toBeTruthy();
        expect(screen.getByText("Enter a 6-digit PIN code")).toBeTruthy();
        expect(document.activeElement).toBe(screen.getByLabelText("Full name"));
        expect(screen.getByLabelText("Full name").getAttribute("aria-invalid")).toBe("true");
        expect(screen.getByLabelText("Full name").getAttribute("aria-describedby")).toBe("address-name-error");
    });

    it("clears a box's message as soon as it is edited", () => {
        show();
        submit();
        type("Full name", "Asha");
        expect(screen.queryByText("Enter your name")).toBeNull();
        expect(screen.getByText("Enter your city")).toBeTruthy();
    });

    it("locks the button while the payment is being set up", async () => {
        let finish;
        onSubmit.mockReturnValue(new Promise((resolve) => (finish = resolve)));
        show();
        fill();
        submit();
        expect(screen.getByRole("button", { name: "Please wait…" }).disabled).toBe(true);
        finish();
        await waitFor(() => expect(screen.getByRole("button", { name: "Pay ₹499" }).disabled).toBe(false));
        expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it("puts the server's field errors under the boxes they belong to", async () => {
        onSubmit.mockRejectedValue(Object.assign(new Error("Invalid request"), { status: 400, details: [{ path: "pincode", message: "Enter a 6-digit PIN code" }] }));
        show();
        fill();
        submit();
        expect(await screen.findByText("Enter a 6-digit PIN code")).toBeTruthy();
        expect(document.activeElement).toBe(screen.getByLabelText("PIN code"));
        expect(toasts.error).not.toHaveBeenCalled();
    });

    it("shows any other failure as a toast, and lets the shopper try again", async () => {
        onSubmit.mockRejectedValue(new Error("Your cart is empty"));
        show();
        fill();
        submit();
        await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("Your cart is empty"));
        expect(screen.getByRole("button", { name: "Pay ₹499" }).disabled).toBe(false);
    });

    it("can start with the boxes filled in", () => {
        show({ initial: { name: "Asha Rao", phone: "", line1: "", line2: "", city: "", state: "", pincode: "" } });
        expect(screen.getByLabelText("Full name").value).toBe("Asha Rao");
    });
});