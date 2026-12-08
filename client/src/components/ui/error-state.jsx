import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// A failed load, shown as a rubber-stamped notice (the look of the login page's error).
// Pass onRetry to add a "Try again" button. message is what the user reads, e.g. error.message.
export default function ErrorState({ title = "Something went wrong", message, onRetry, className }) {
    return (
        <div
            role="alert"
            className={cn(
                "mx-auto max-w-[480px] -rotate-1 rounded border-2.5 border-bad bg-white/40 p-4 text-bad outline outline-[1.5px] outline-offset-2 outline-bad dark:bg-card",
                className,
            )}
        >
            <b className="mb-0.5 block font-mono text-xs font-black uppercase tracking-[.14em]">{title}</b>
            {message && <p className="text-sm font-bold leading-[1.35]">{message}</p>}
            {onRetry && (
                <Button variant="small" onClick={onRetry} className="mt-3 border-bad text-bad enabled:hover:bg-bad enabled:hover:text-white">
                    Try again
                </Button>
            )}
        </div>
    );
}