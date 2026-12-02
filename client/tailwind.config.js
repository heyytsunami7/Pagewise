/** @type {import('tailwindcss').Config} */
// "rgb(var(--paper) / <alpha-value>)" lets classes like bg-paper/50 work with the CSS variables.
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "node_modules/flowbite-react/**/*.{js,ts,jsx,tsx}"
  ],
  // The theme switch sets data-theme="dark" on <html>. Most colours flip through the variables;
  // dark: is only for the few things that change by more than colour.
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        paper: token("paper"),
        ink: token("ink"),
        mute: token("mute"),
        // shadcn/ui's colour names, mapped onto Pagewise tokens so its components arrive in our colours.
        // (card now also has a foreground; bg-card still works.)
        background: token("paper"),
        foreground: token("ink"),
        card: { DEFAULT: token("card"), foreground: token("ink") },
        popover: { DEFAULT: token("card"), foreground: token("ink") },
        primary: { DEFAULT: token("ink"), foreground: token("paper") },
        secondary: { DEFAULT: token("butter"), foreground: token("ink") },
        muted: { DEFAULT: token("tint"), foreground: token("mute") },
        accent: { DEFAULT: token("peach"), foreground: token("ink") },
        destructive: { DEFAULT: token("bad"), foreground: token("c") },
        border: token("ink"),
        input: token("ink"),
        ring: token("acc"),
        bad: token("bad"), // error red,
        tint: token("tint"),
        pri: token("pri"),
        acc: token("acc"),
        hot: token("hot"),
        peach: token("peach"),
        apricot: token("apricot"),
        butter: token("butter"),
        rim: token("rim"),
        k: token("k"), // fixed black: text on orange
        c: token("c"), // fixed cream: text on dark
        foot: token("foot"),
        line: "rgb(var(--ink) / 0.18)",
      },
      fontFamily: {
        sans: ['"DM Sans Variable"', "system-ui", "sans-serif"], // body
        serif: ['"DM Sans Variable"', "system-ui", "sans-serif"], // the "book voice": italics, ledes
        display: ['"Outfit Variable"', "system-ui", "sans-serif"], // headings, buttons, prices
        hand: ['"Outfit Variable"', "system-ui", "sans-serif"], // handwritten notes
        mono: ['"IBM Plex Mono"', "ui-monospace", "Menlo", "monospace"], // labels, authors
      },
      borderWidth: { 2.5: "2.5px" },
      borderRadius: { pill: "99px" },
      // Hard offset shadows: ink in light mode, orange in dark mode (see --hard).
      boxShadow: {
        "hard-sm": "3px 3px 0 rgb(var(--hard))",
        hard: "5px 5px 0 rgb(var(--hard))",
        "hard-lg": "6px 6px 0 rgb(var(--hard))",
      },
      maxWidth: { wrap: "1200px" },
      // The design is desktop-first, so these are max-width breakpoints: lt1000:hidden = "hide at 1000px and below".
      screens: {
        lt1000: { max: "1000px" },
        lt900: { max: "900px" },
        lt700: { max: "700px" },
        lt560: { max: "560px" },
      },
    },
  },
  plugins: [require('flowbite/plugin')],
}