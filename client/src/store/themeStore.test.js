// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import indexHtml from "../../index.html?raw";

const root = document.documentElement;

// A fake "prefers dark" setting the test can flip: matchMedia(...).matches plus change events.
let systemDark;
let listeners;
function fakeMatchMedia() {
    listeners = new Set();
    window.matchMedia = vi.fn(() => ({
        get matches() {
            return systemDark;
        },
        addEventListener: (_type, fn) => listeners.add(fn),
        removeEventListener: (_type, fn) => listeners.delete(fn),
    }));
}
const changeSystem = (dark) => {
    systemDark = dark;
    listeners.forEach((fn) => fn({ matches: dark }));
};

// Load the store fresh, as if the page had just opened with this data-theme already set.
async function loadStore(initialTheme) {
    vi.resetModules();
    if (initialTheme) root.dataset.theme = initialTheme;
    else delete root.dataset.theme;
    return (await import("./themeStore")).useThemeStore;
}

beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    systemDark = false;
    fakeMatchMedia();
    delete root.dataset.theme;
    root.className = "";
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe("pre-paint script in index.html", () => {
    // The inline script that sets data-theme before the first paint.
    const script = indexHtml.match(/<script>(.*?)<\/script>/s)[1];
    const run = () => new Function(script)();

    it("uses the saved choice, even against the system setting", () => {
        localStorage.setItem("theme", "dark");
        systemDark = false;
        run();
        expect(root.dataset.theme).toBe("dark");

        localStorage.setItem("theme", "light");
        systemDark = true;
        run();
        expect(root.dataset.theme).toBe("light");
    });

    it("follows the system setting when nothing is saved", () => {
        systemDark = true;
        run();
        expect(root.dataset.theme).toBe("dark");

        systemDark = false;
        run();
        expect(root.dataset.theme).toBe("light");
    });

    it("ignores a saved value that is not light or dark", () => {
        localStorage.setItem("theme", "purple");
        systemDark = true;
        run();
        expect(root.dataset.theme).toBe("dark");
    });

    it("still works when storage is blocked", () => {
        vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
            throw new Error("blocked");
        });
        systemDark = true;
        run();
        expect(root.dataset.theme).toBe("dark");
    });
});

describe("themeStore", () => {
    it("starts with the theme the page already set", async () => {
        expect((await loadStore("dark")).getState().theme).toBe("dark");
        expect((await loadStore("light")).getState().theme).toBe("light");
        expect((await loadStore(null)).getState().theme).toBe("light");
    });

    it("toggle flips the theme, saves it, and updates data-theme", async () => {
        const store = await loadStore("light");

        store.getState().toggle();
        expect(store.getState().theme).toBe("dark");
        expect(root.dataset.theme).toBe("dark");
        expect(localStorage.getItem("theme")).toBe("dark");

        store.getState().toggle();
        expect(store.getState().theme).toBe("light");
        expect(root.dataset.theme).toBe("light");
        expect(localStorage.getItem("theme")).toBe("light");
    });

    it("fades colours for 420 ms after a switch, then stops", async () => {
        const store = await loadStore("light");

        store.getState().toggle();
        expect(root.classList.contains("theme-anim")).toBe(true);

        vi.advanceTimersByTime(419);
        expect(root.classList.contains("theme-anim")).toBe(true);
        vi.advanceTimersByTime(1);
        expect(root.classList.contains("theme-anim")).toBe(false);
    });

    it("still switches when storage is blocked", async () => {
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
            throw new Error("blocked");
        });
        const store = await loadStore("light");

        store.getState().toggle();

        expect(store.getState().theme).toBe("dark");
        expect(root.dataset.theme).toBe("dark");
    });

    it("follows the system setting until the visitor chooses", async () => {
        const store = await loadStore("light");
        const stop = store.getState().init();

        changeSystem(true);
        expect(store.getState().theme).toBe("dark");
        expect(root.dataset.theme).toBe("dark");

        changeSystem(false);
        expect(store.getState().theme).toBe("light");

        stop();
    });

    it("stops following the system once a choice is saved", async () => {
        const store = await loadStore("light");
        const stop = store.getState().init();

        store.getState().toggle(); // the visitor picks dark
        changeSystem(false);
        changeSystem(true);
        changeSystem(false);

        expect(store.getState().theme).toBe("dark");
        expect(root.dataset.theme).toBe("dark");
        stop();
    });

    it("stops listening to the system when its cleanup function is called", async () => {
        const store = await loadStore("light");
        const stop = store.getState().init();
        expect(listeners.size).toBe(1);

        stop();

        expect(listeners.size).toBe(0);
    });
});