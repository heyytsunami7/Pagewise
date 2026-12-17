import { barcodeBars } from "@/utils/barcode";

/**
 * A barcode with its number underneath, as printed on the receipt (spec 7.7).
 *   <Barcode code="20261017" className="h-[34px]" />
 * The bars are decoration (hidden from screen readers); the number is real text. The bars stretch
 * to the width they are given, className sets their height (46px by default).
 */
export default function Barcode({ code, className = "h-[46px]" }) {
    const { width, bars } = barcodeBars(code);
    return (
        <div>
            <svg viewBox={`0 0 ${width} 40`} preserveAspectRatio="none" aria-hidden="true" className={`block w-full ${className}`}>
                {bars.map(({ x, w }) => (
                    <rect key={x} x={x} y="0" width={w} height="40" fill="#0b0b0b" />
                ))}
            </svg>
            <div className="mt-1 text-center font-mono text-xs tracking-[.2em]">{code.replace(/(\d{4})(\d{4})/, "$1 $2")}</div>
        </div>
    );
}