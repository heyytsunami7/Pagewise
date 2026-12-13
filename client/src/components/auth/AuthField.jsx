import { forwardRef } from "react";
import { cn } from "@/lib/utils";

/**
 * One line on the borrower's card: a small label over an input with an underline.
 *   <AuthField id="email" name="email" label="Email address" type="email" error={errors.email} />
 * error is the message to show (or empty). Children go beside the input, for example the
 * Show/Hide button of a password field (put them in `action`).
 */
const AuthField = forwardRef(({ id, label, error, action, className, ...input }, ref) => {
    const errorId = `${id}-error`;
    return (
        <div className="relative mb-[18px]">
            <label htmlFor={id} className="mb-0.5 block font-mono text-[11.5px] font-bold uppercase leading-[normal] tracking-[.12em] text-[#6b6660]">
                {label}
            </label>
            <div className="relative">
                <input
                    ref={ref}
                    id={id}
                    aria-invalid={error ? "true" : "false"}
                    aria-describedby={error ? errorId : undefined}
                    className={cn(
                        "h-11 w-full rounded-none border-0 border-b-[2.5px] border-k bg-transparent px-0.5 font-sans text-lg font-medium text-k transition-[border-color,background-color] duration-200",
                        "placeholder:text-[rgba(11,11,11,.38)] focus-visible:border-[#d9421f] focus-visible:bg-white/35 focus-visible:outline-none",
                        "aria-[invalid=true]:border-[#d9421f] aria-[invalid=true]:bg-[rgba(217,66,31,.08)]",
                        action && "pr-16",
                        className,
                    )}
                    {...input}
                />
                {action}
            </div>
            {error && (
                <p
                    id={errorId}
                    className="mt-1.5 flex items-center gap-1.5 font-sans text-[13.5px] font-semibold leading-[normal] text-[#b3311a] before:grid before:h-4 before:w-4 before:flex-none before:place-items-center before:rounded-full before:bg-[#b3311a] before:font-display before:text-[11px] before:font-extrabold before:text-white before:content-['!']"
                >
                    {error}
                </p>
            )}
        </div>
    );
});
AuthField.displayName = "AuthField";

export default AuthField;