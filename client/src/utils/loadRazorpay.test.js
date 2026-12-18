// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from "vitest";
import { RAZORPAY_SRC } from "./loadRazorpay";

const scripts = () => [...document.head.querySelectorAll(`script[src="${RAZORPAY_SRC}"]`)];
let loadRazorpay;

beforeEach(async () => {
    document.head.innerHTML = "";
    delete window.Razorpay;
    // the module remembers a load in progress, so every test starts with a fresh copy
    vi.resetModules();
    ({ loadRazorpay } = await import("./loadRazorpay"));
});

describe("loadRazorpay", () => {
    it("adds the script once, however many times it is asked, and resolves with window.Razorpay when it loads", async () => {
        const first = loadRazorpay();
        const second = loadRazorpay();
        expect(scripts()).toHaveLength(1);
        expect(scripts()[0].async).toBe(true);

        const Razorpay = function Razorpay() { };
        window.Razorpay = Razorpay;
        scripts()[0].onload();
        await expect(first).resolves.toBe(Razorpay);
        await expect(second).resolves.toBe(Razorpay);
    });

    it("does not add the script again once Razorpay is there", async () => {
        const Razorpay = function Razorpay() { };
        window.Razorpay = Razorpay;
        await expect(loadRazorpay()).resolves.toBe(Razorpay);
        expect(scripts()).toHaveLength(0);
    });

    it("rejects with a message to show when the script cannot be loaded, and tries again next time", async () => {
        const failed = loadRazorpay();
        scripts()[0].onerror();
        await expect(failed).rejects.toThrow("Could not load the payment window");
        expect(scripts()).toHaveLength(0);

        const retry = loadRazorpay();
        expect(scripts()).toHaveLength(1);
        window.Razorpay = function Razorpay() { };
        scripts()[0].onload();
        await expect(retry).resolves.toBe(window.Razorpay);
    });

    it("rejects when the script loads but defines nothing", async () => {
        const broken = loadRazorpay();
        scripts()[0].onload();
        await expect(broken).rejects.toThrow("Could not load the payment window");
    });
});