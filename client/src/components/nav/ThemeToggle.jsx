import { useThemeStore } from "@/store/themeStore";
import { roundButton } from "@/components/nav/roundButton";
import { cn } from "@/lib/utils";

/**
 * The round light/dark switch in the navbar: a moon in light mode, a sun in dark mode.
 * On hover it tilts and the icon spins. The choice is remembered by the theme store.
 */
export default function ThemeToggle({ className }) {
    const dark = useThemeStore((state) => state.theme === "dark");
    const toggle = useThemeStore((state) => state.toggle);

    return (
        <button
            type="button"
            onClick={toggle}
            aria-pressed={dark}
            aria-label="Dark theme"
            className={cn(roundButton, "hover:-rotate-[14deg]", className)}
        >
            <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="h-[22px] w-[22px] transition-transform duration-[400ms] ease-[cubic-bezier(.3,1.4,.5,1)] group-hover/btn:rotate-[200deg] group-hover/btn:scale-110 motion-reduce:transition-none"
            >
                {dark ? (
                    <>
                        <circle cx="12" cy="12" r="4" />
                        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                    </>
                ) : (
                    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
                )}
            </svg>
        </button>
    );
}