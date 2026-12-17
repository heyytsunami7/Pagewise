/**
 * The bars of the receipt barcode (spec 7.7). For each digit n of the code plus a final "7", four
 * bars are laid out with widths ((n + 3k) % 3) + 1, and only the even ones (k = 0, 2) are drawn;
 * there is 1 between bars and 2 between digits.
 *   barcodeBars("20261017") -> { width, bars: [{ x, w }, ...] }
 */
export function barcodeBars(code) {
    const bars = [];
    let x = 0;
    for (const ch of `${code}7`) {
        const n = Number(ch) || 0;
        for (let k = 0; k < 4; k++) {
            const w = ((n + k * 3) % 3) + 1;
            if (k % 2 === 0) bars.push({ x, w });
            x += w + 1;
        }
        x += 2;
    }
    return { width: x, bars };
}

/**
 * The 8-digit number printed under the barcode. It comes from the cart, so the same cart always
 * gives the same code: a small rolling hash over each line's book and quantity. Real book ids are
 * 24 hex characters, so the last 6 (the part that counts up) stand in for the book's number.
 *   cartCode(items) -> "04180269"
 */
export function cartCode(items) {
    const hash = items.reduce((a, item) => (a * 31 + (parseInt(item.bookId.slice(-6), 16) || 0) * 7 + item.qty) % 100000000, 17);
    return String(hash).padStart(8, "0");
}