import { forwardRef } from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

// Pill buttons you can switch on and off (spec 5.2, 5.9, 5.13). Pass `pressed` to show them selected;
// it is also announced to screen readers through aria-pressed. Put them in a role="group" with a label.
//   hero    the tilted "Popular:" chips under the hero search. Odd chips lean left, even chips right
//           (counted among the buttons, so a text label before them does not shift the pattern).
//   tab     the collection tabs: a hard shadow that flattens when pressed in.
//   amount  the gift-card amounts on the orange ticket: always black on orange.
const chipVariants = cva("inline-flex items-center justify-center whitespace-nowrap rounded-pill font-display", {
    variants: {
        variant: {
            hero: [
                "-rotate-2 [&:nth-of-type(even)]:rotate-[1.5deg] border-2 border-ink bg-card px-4 py-1.5 text-sm font-bold text-ink shadow-hard-sm",
                "[transition:background-color_.15s,color_.15s,transform_.2s,box-shadow_.2s]",
                "hover:translate-y-[-2px] hover:!rotate-0 hover:bg-ink hover:text-paper hover:shadow-[4px_4px_0_rgb(var(--pri))]",
                "aria-pressed:bg-ink aria-pressed:text-paper",
                "leading-[normal]",
            ],
            tab: [
                "border-2.5 border-ink bg-card px-5 py-[9px] text-[15px] font-extrabold text-ink shadow-hard-sm",
                "[transition:transform_.1s,box-shadow_.1s,background-color_.15s,color_.15s]",
                "hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_rgb(var(--hard))]",
                "active:translate-x-0.5 active:translate-y-0.5 active:shadow-[0_0_0_rgb(var(--hard))]",
                "aria-pressed:bg-ink aria-pressed:text-paper aria-pressed:shadow-[3px_3px_0_rgb(var(--acc))]",
                "dark:aria-pressed:border-pri dark:aria-pressed:bg-pri dark:aria-pressed:text-k",
                "leading-[normal]",
            ],
            amount: [
                "border-2.5 border-k bg-transparent px-[18px] py-1.5 text-base font-extrabold text-k",
                "[transition:transform_.18s_cubic-bezier(.3,1.6,.5,1),background-color_.15s,color_.15s]",
                "hover:-translate-y-0.5 hover:-rotate-2",
                "aria-pressed:bg-k aria-pressed:text-pri",
                "leading-[normal]",
            ],
        },
    },
    defaultVariants: { variant: "hero" },
});

const Chip = forwardRef(({ className, variant, pressed, type = "button", ...props }, ref) => (
    <button ref={ref} type={type} aria-pressed={pressed} className={cn(chipVariants({ variant }), className)} {...props} />
));
Chip.displayName = "Chip";

export default Chip;