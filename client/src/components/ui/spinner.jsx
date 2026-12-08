import { cn } from "@/lib/utils";

// A small orange spinner. The label is read out by screen readers; the ring itself is decorative.
// It stands still for people who prefer reduced motion.
export default function Spinner({ label = "Loading", className }) {
    return (
        <span role="status" className={cn("inline-flex items-center", className)}>
            <span aria-hidden="true" className="block h-7 w-7 rounded-full border-[3px] border-line border-t-pri motion-safe:animate-spin" />
            <span className="sr-only">{label}</span>
        </span>
    );
}