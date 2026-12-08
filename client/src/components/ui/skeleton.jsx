import { cn } from "@/lib/utils";

// A pulsing placeholder block shown while something loads. Size it with className: "h-6 w-40", "aspect-[2/3]".
// It does not pulse for people who prefer reduced motion.
export default function Skeleton({ className, ...props }) {
    return <div aria-hidden="true" className={cn("rounded-md bg-butter motion-safe:animate-pulse", className)} {...props} />;
}