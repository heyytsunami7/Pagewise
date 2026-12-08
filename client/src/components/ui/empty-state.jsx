import { cn } from "@/lib/utils";

// What to show when a list has nothing in it: a short title, an optional sentence, and an optional action.
//   <EmptyState title="No books match that" action={<Button variant="small">Clear filters</Button>}>Try a shorter search.</EmptyState>
export default function EmptyState({ title, children, action, className }) {
    return (
        <div className={cn("rounded-2xl border-2.5 border-dashed border-ink/40 px-6 py-12 text-center", className)}>
            <p className="font-display text-xl font-extrabold">{title}</p>
            {children && <p className="mx-auto mt-2 max-w-[44ch] font-serif text-lg italic text-mute">{children}</p>}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}