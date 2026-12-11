/**
 * How far down the page the reader is, from 0 (top) to 1 (bottom).
 * A page that is not taller than the window counts as 0, so nothing divides by zero.
 */
export function scrollProgress(scrollY, scrollHeight, viewportHeight) {
    const max = scrollHeight - viewportHeight;
    if (!(max > 0)) return 0;
    return Math.min(1, Math.max(0, scrollY / max));
}