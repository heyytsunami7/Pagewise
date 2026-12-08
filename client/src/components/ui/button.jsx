import { forwardRef } from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

// The Pagewise buttons (spec 6.2). Built the shadcn/ui way: a cva recipe plus a thin component.
//   default      the big black pill. Lifts, turns orange and a shine sweeps across on hover.
//   onOrange     the same, for buttons that sit on an orange surface: it turns white instead.
//   small        the outlined pill used for "Add to cart": springs up and tilts on hover, shrinks on press.
//   destructive  for delete and archive actions: red, turns black on hover.
const buttonVariants = cva(
    "inline-flex items-center justify-center whitespace-nowrap rounded-pill font-display disabled:opacity-45",
    {
        variants: {
            variant: {
                default: [
                    "relative gap-2.5 overflow-hidden border-2.5 border-k bg-k px-[26px] py-[13px] text-[15px] font-extrabold tracking-[.01em] text-white disabled:pointer-events-none",
                    "transition-[background-color,color,border-color,transform,box-shadow] duration-200",
                    "hover:-translate-y-[3px] hover:border-acc hover:bg-acc hover:text-k hover:shadow-[0_5px_0_rgba(0,0,0,.28)]",
                    "active:translate-y-0 active:shadow-none",
                    // the shine: a pale slanted stripe that sweeps from left to right on hover
                    "after:pointer-events-none after:absolute after:inset-y-0 after:left-[-70%] after:w-[45%] after:skew-x-[-20deg] after:content-['']",
                    "after:bg-[linear-gradient(100deg,transparent,rgba(255,255,255,.5),transparent)]",
                    "hover:after:left-[130%] hover:after:transition-[left] hover:after:duration-[650ms]",
                    "leading-[normal]",
                ],
                onOrange: [
                    "relative gap-2.5 overflow-hidden border-2.5 border-k bg-k px-[26px] py-[13px] text-[15px] font-extrabold tracking-[.01em] text-white disabled:pointer-events-none",
                    "transition-[background-color,color,border-color,transform,box-shadow] duration-200",
                    "hover:-translate-y-[3px] hover:border-white hover:bg-white hover:text-k hover:shadow-[0_5px_0_rgba(0,0,0,.28)]",
                    "active:translate-y-0 active:shadow-none",
                    "after:pointer-events-none after:absolute after:inset-y-0 after:left-[-70%] after:w-[45%] after:skew-x-[-20deg] after:content-['']",
                    "after:bg-[linear-gradient(100deg,transparent,rgba(255,255,255,.5),transparent)]",
                    "hover:after:left-[130%] hover:after:transition-[left] hover:after:duration-[650ms]",
                    "leading-[normal]",
                ],
                small: [
                    "border-2 border-ink bg-transparent px-[15px] py-1.5 text-[13px] font-bold text-ink",
                    "[transition:background-color_.15s,color_.15s,transform_.2s_cubic-bezier(.3,1.6,.5,1)]",
                    "enabled:hover:-translate-y-0.5 enabled:hover:-rotate-2 enabled:hover:bg-ink enabled:hover:text-paper",
                    "enabled:active:scale-[.93] disabled:cursor-not-allowed",
                    "leading-[normal]",
                ],
                destructive: [
                    "relative gap-2.5 border-2.5 border-bad bg-bad px-[26px] py-[13px] text-[15px] font-extrabold tracking-[.01em] text-white disabled:pointer-events-none",
                    "transition-[background-color,color,border-color,transform] duration-200",
                    "hover:-translate-y-0.5 hover:border-k hover:bg-k active:translate-y-0",
                    "leading-[normal]",
                ],
            },
        },
        defaultVariants: { variant: "default" },
    },
);

// Every variant sets leading-[normal] after its text size: tailwind-merge would otherwise drop it
// when the two are merged by cn().
// type defaults to "button", so a button inside a form never submits it by accident.
// For a link that looks like a button, use buttonVariants: <Link className={buttonVariants()}>...</Link>
const Button = forwardRef(({ className, variant, type = "button", ...props }, ref) => (
    <button ref={ref} type={type} className={cn(buttonVariants({ variant }), className)} {...props} />
));
Button.displayName = "Button";

// buttonVariants is exported next to the component on purpose (the shadcn/ui way), so links can share the look
// eslint-disable-next-line react-refresh/only-export-components
export { Button, buttonVariants };