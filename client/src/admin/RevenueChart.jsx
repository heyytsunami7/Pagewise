import { formatPrice } from "@/utils/formatPrice";

const BAR = 12;
const GAP = 4;
const HEIGHT = 140;

const label = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

/**
 * A bar chart of revenue, one bar per day (drawn as SVG, no chart library).
 *   <RevenueChart daily={[{ date: "2026-12-19", revenuePaise: 30000, orders: 1 }, ...]} />
 * Each bar has a tooltip; the whole chart is described to screen readers in one sentence.
 */
export default function RevenueChart({ daily }) {
    const max = Math.max(...daily.map((day) => day.revenuePaise), 1);
    const total = daily.reduce((sum, day) => sum + day.revenuePaise, 0);
    const width = daily.length * (BAR + GAP) - GAP;
    return (
        <figure>
            <svg
                viewBox={`0 0 ${width} ${HEIGHT}`}
                role="img"
                aria-label={`Revenue per day, ${label(daily[0].date)} to ${label(daily[daily.length - 1].date)}: ${formatPrice(total)} in all`}
                className="block h-auto w-full"
                preserveAspectRatio="none"
            >
                {daily.map((day, i) => {
                    const h = day.revenuePaise === 0 ? 2 : Math.max(4, (day.revenuePaise / max) * HEIGHT);
                    return (
                        <rect key={day.date} x={i * (BAR + GAP)} y={HEIGHT - h} width={BAR} height={h} className={day.revenuePaise === 0 ? "fill-ink/20" : "fill-ink"}>
                            <title>{`${label(day.date)}: ${formatPrice(day.revenuePaise)}, ${day.orders} ${day.orders === 1 ? "order" : "orders"}`}</title>
                        </rect>
                    );
                })}
            </svg>
            <figcaption className="mt-2 flex justify-between font-mono text-xs text-mute">
                <span>{label(daily[0].date)}</span>
                <span>Tallest day: {formatPrice(max === 1 ? 0 : max)}</span>
                <span>{label(daily[daily.length - 1].date)}</span>
            </figcaption>
        </figure>
    );
}