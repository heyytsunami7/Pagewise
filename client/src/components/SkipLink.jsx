/**
 * "Skip to content": the first thing a keyboard or screen reader user reaches. It stays hidden
 * until it has focus, then jumps past the navbar to the page (<main id="main">).
 *   <SkipLink />
 */
export default function SkipLink() {
    return (
        <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:border-2.5 focus:border-ink focus:bg-paper focus:px-4 focus:py-2 focus:font-mono focus:text-sm focus:font-bold focus:leading-[normal] focus:text-ink"
        >
            Skip to content
        </a>
    );
}
