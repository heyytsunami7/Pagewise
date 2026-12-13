import { forwardRef, useState } from "react";
import AuthField from "@/components/auth/AuthField";

/**
 * A password line on the borrower's card with a Show/Hide button on its right edge.
 * It takes the same props as AuthField (id, label, error, ...).
 */
const PasswordField = forwardRef(({ id, ...props }, ref) => {
    const [shown, setShown] = useState(false);
    return (
        <AuthField
            ref={ref}
            id={id}
            type={shown ? "text" : "password"}
            action={
                <button
                    type="button"
                    onClick={() => setShown((value) => !value)}
                    aria-controls={id}
                    aria-pressed={shown}
                    className="absolute bottom-2 right-0 font-mono text-[11.5px] font-bold uppercase leading-[normal] tracking-[.08em] text-k underline underline-offset-[3px]"
                >
                    {shown ? "Hide" : "Show"}
                </button>
            }
            {...props}
        />
    );
});
PasswordField.displayName = "PasswordField";

export default PasswordField;