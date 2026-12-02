import { create } from "zustand";

const KEY = "theme";
const systemQuery = () => matchMedia("(prefers-color-scheme: dark)");

// The visitor's saved choice, or null if they never chose (or storage is blocked).
function savedTheme() {
    try {
        const value = localStorage.getItem(KEY);
        return value === "light" || value === "dark" ? value : null;
    } catch {
        return null;
    }
}

let fadeTimer;

// Set data-theme on <html>. theme-anim makes every colour fade for a moment (see index.css).
function apply(theme) {
    const root = document.documentElement;
    root.classList.add("theme-anim");
    root.dataset.theme = theme;
    clearTimeout(fadeTimer);
    fadeTimer = setTimeout(() => root.classList.remove("theme-anim"), 420);
}

export const useThemeStore = create((set, get) => ({
    // index.html already set data-theme before the first paint; this just reads it.
    theme: document.documentElement.dataset.theme === "dark" ? "dark" : "light",

    toggle() {
        const next = get().theme === "dark" ? "light" : "dark";
        try {
            localStorage.setItem(KEY, next);
        } catch {
            // Storage blocked (private mode): the switch still works for this visit.
        }
        apply(next);
        set({ theme: next });
    },

    // Call once at startup. Until the visitor picks a theme, follow the system setting live.
    // Returns a function that stops listening.
    init() {
        const query = systemQuery();
        const onChange = (event) => {
            if (savedTheme()) return;
            const next = event.matches ? "dark" : "light";
            apply(next);
            set({ theme: next });
        };
        query.addEventListener("change", onChange);
        return () => query.removeEventListener("change", onChange);
    },
}));