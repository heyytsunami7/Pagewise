// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import NewsletterTicket from "./NewsletterTicket";

afterEach(cleanup);

const typeEmail = (text) => fireEvent.change(screen.getByLabelText("Email address"), { target: { value: text } });
const join = () => fireEvent.submit(screen.getByRole("button", { name: "Join" }).closest("form"));

describe("NewsletterTicket", () => {
    it("sends the trimmed email, thanks the reader and empties the box", async () => {
        const onSubscribe = vi.fn(() => Promise.resolve());
        render(<NewsletterTicket onSubscribe={onSubscribe} />);
        typeEmail("  kim@example.com ");
        join();
        expect(onSubscribe).toHaveBeenCalledWith("kim@example.com");
        expect((await screen.findByRole("status")).textContent).toBe("Thanks! Check your inbox.");
        expect(screen.getByLabelText("Email address").value).toBe("");
    });

    it("shows the error message when signing up fails, and keeps the email", async () => {
        const onSubscribe = vi.fn(() => Promise.reject(new Error("That address is already on the list.")));
        render(<NewsletterTicket onSubscribe={onSubscribe} />);
        typeEmail("kim@example.com");
        join();
        await waitFor(() => expect(screen.getByRole("status").textContent).toBe("That address is already on the list."));
        expect(screen.getByLabelText("Email address").value).toBe("kim@example.com");
    });

    it("falls back to a plain message when the error has none", async () => {
        render(<NewsletterTicket onSubscribe={() => Promise.reject({})} />);
        typeEmail("kim@example.com");
        join();
        await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Could not sign you up. Try again."));
    });

    it("does nothing for a blank email", () => {
        const onSubscribe = vi.fn();
        render(<NewsletterTicket onSubscribe={onSubscribe} />);
        typeEmail("   ");
        join();
        expect(onSubscribe).not.toHaveBeenCalled();
    });

    it("will not send twice while the first sign-up is still going", () => {
        const onSubscribe = vi.fn(() => new Promise(() => { }));
        render(<NewsletterTicket onSubscribe={onSubscribe} />);
        typeEmail("kim@example.com");
        join();
        join();
        expect(onSubscribe).toHaveBeenCalledTimes(1);
        expect(screen.getByRole("button", { name: "Join" }).disabled).toBe(true);
    });

    it("is switched off, and says so, when there is nothing to sign up to", () => {
        render(<NewsletterTicket />);
        expect(screen.getByLabelText("Email address").disabled).toBe(true);
        expect(screen.getByRole("button", { name: "Join" }).disabled).toBe(true);
        expect(screen.getByRole("status").textContent).toBe("The letter is not open yet.");
    });
});