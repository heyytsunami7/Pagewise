// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";

const api = vi.hoisted(() => ({ deleteBook: vi.fn(), restoreBook: vi.fn() }));
vi.mock("@/api/adminBooks", () => api);
const toasts = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("react-hot-toast", () => ({ default: toasts }));
import BookActions from "./BookActions";

const active = { _id: "b1", title: "The Hobbit", isActive: true };
const archived = { ...active, isActive: false };

let onDone;
const show = (book) => render(<BookActions book={book} onDone={onDone} />);

beforeEach(() => {
    onDone = vi.fn();
    api.deleteBook.mockReset();
    api.restoreBook.mockReset();
    toasts.success.mockReset();
    toasts.error.mockReset();
});
afterEach(cleanup);

describe("BookActions", () => {
    it("offers Delete on an active book and Restore on an archived one", () => {
        show(active);
        expect(screen.getByRole("button", { name: "Delete The Hobbit" })).toBeTruthy();
        expect(screen.queryByRole("button", { name: /Restore/ })).toBeNull();
        cleanup();
        show(archived);
        expect(screen.getByRole("button", { name: "Restore The Hobbit" })).toBeTruthy();
        expect(screen.queryByRole("button", { name: /Delete/ })).toBeNull();
    });

    it("asks first, and Cancel changes nothing", () => {
        show(active);
        fireEvent.click(screen.getByRole("button", { name: "Delete The Hobbit" }));
        expect(screen.getByText("Sure?")).toBeTruthy();
        expect(api.deleteBook).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
        expect(screen.queryByText("Sure?")).toBeNull();
        expect(api.deleteBook).not.toHaveBeenCalled();
        expect(onDone).not.toHaveBeenCalled();
    });

    it("deletes a book nobody ordered, says so, and reloads the list", async () => {
        api.deleteBook.mockResolvedValue({ archived: false, deleted: true });
        show(active);
        fireEvent.click(screen.getByRole("button", { name: "Delete The Hobbit" }));
        fireEvent.click(screen.getByRole("button", { name: "Yes, delete" }));
        await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
        expect(api.deleteBook).toHaveBeenCalledWith("b1");
        expect(toasts.success).toHaveBeenCalledWith("Deleted “The Hobbit”");
    });

    it("says when the server archived the book instead, because it was ordered", async () => {
        api.deleteBook.mockResolvedValue({ archived: true, deleted: false });
        show(active);
        fireEvent.click(screen.getByRole("button", { name: "Delete The Hobbit" }));
        fireEvent.click(screen.getByRole("button", { name: "Yes, delete" }));
        await waitFor(() => expect(onDone).toHaveBeenCalled());
        expect(toasts.success).toHaveBeenCalledWith("“The Hobbit” has orders, so it was archived instead");
    });

    it("restores an archived book and reloads the list", async () => {
        api.restoreBook.mockResolvedValue({ ...active });
        show(archived);
        fireEvent.click(screen.getByRole("button", { name: "Restore The Hobbit" }));
        await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
        expect(api.restoreBook).toHaveBeenCalledWith("b1");
        expect(toasts.success).toHaveBeenCalledWith("Restored “The Hobbit”");
    });

    it("shows the error and does not reload when the server refuses", async () => {
        api.deleteBook.mockRejectedValue(new Error("Not allowed"));
        show(active);
        fireEvent.click(screen.getByRole("button", { name: "Delete The Hobbit" }));
        fireEvent.click(screen.getByRole("button", { name: "Yes, delete" }));
        await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("Not allowed"));
        expect(onDone).not.toHaveBeenCalled();
        // still asking, and the buttons work again
        expect(screen.getByRole("button", { name: "Yes, delete" }).disabled).toBe(false);
    });

    it("locks the buttons while the request is running, so it cannot be sent twice", async () => {
        let finish;
        api.deleteBook.mockReturnValue(new Promise((resolve) => (finish = resolve)));
        show(active);
        fireEvent.click(screen.getByRole("button", { name: "Delete The Hobbit" }));
        fireEvent.click(screen.getByRole("button", { name: "Yes, delete" }));
        expect(screen.getByRole("button", { name: "Yes, delete" }).disabled).toBe(true);
        expect(screen.getByRole("button", { name: "Cancel" }).disabled).toBe(true);
        finish({ archived: false, deleted: true });
        await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
        expect(api.deleteBook).toHaveBeenCalledTimes(1);
    });
});