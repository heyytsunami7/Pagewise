import { cn } from "@/lib/utils";

// Animated orange halftone dots (see styles/paper.css). Put it inside a `relative` section;
// the hero also needs `isolate` so the dots can sit behind its text.
const VARIANT = { hero: "halftone-hero", footer: "halftone-footer", auth: "halftone-auth" };
export default function Halftone({ variant, className }) {
    return <div aria-hidden="true" className={cn("halftone", VARIANT[variant], className)} />;
}