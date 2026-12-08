/**
 * What to show in a row of page buttons: the first and last page, the current page and its
 * neighbours, and "gap" where pages are left out. A gap that would hide just one page shows that page.
 *   pageItems(1, 3)   -> [1, 2, 3]
 *   pageItems(10, 20) -> [1, "gap", 9, 10, 11, "gap", 20]
 */
export function pageItems(page, total, siblings = 1) {
    const wanted = new Set([1, total]);
    for (let p = page - siblings; p <= page + siblings; p++) {
        if (p >= 1 && p <= total) wanted.add(p);
    }
    const pages = [...wanted].sort((a, b) => a - b);

    const items = [];
    pages.forEach((p, i) => {
        const previous = pages[i - 1];
        if (previous !== undefined) {
            if (p - previous === 2) items.push(previous + 1);
            else if (p - previous > 2) items.push("gap");
        }
        items.push(p);
    });
    return items;
}