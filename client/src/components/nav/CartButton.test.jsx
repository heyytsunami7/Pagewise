// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import CartButton from "./CartButton";

afterEach(cleanup);

describe("CartButton", () => {
  it("has no badge when the cart is empty", () => {
    const { container } = render(<CartButton />);
    expect(screen.getByRole("button", { name: "Open cart" })).toBeTruthy();
    expect(container.querySelector("b")).toBeNull();
  });

  it("shows how many items are in the cart, for sight and for screen readers", () => {
    const { container, rerender } = render(<CartButton count={3} />);
    expect(screen.getByRole("button", { name: "Open cart, 3 items" })).toBeTruthy();
    expect(container.querySelector("b").textContent).toBe("3");
    rerender(<CartButton count={1} />);
    expect(screen.getByRole("button", { name: "Open cart, 1 item" })).toBeTruthy();
  });

  it("shortens a huge count", () => {
    const { container } = render(<CartButton count={120} />);
    expect(container.querySelector("b").textContent).toBe("99+");
  });

  it("calls onClick", () => {
    const onClick = vi.fn();
    render(<CartButton onClick={onClick} />);
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});