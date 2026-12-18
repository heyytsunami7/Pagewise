import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { roundButton } from "@/components/nav/roundButton";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ITEM =
    "block w-full px-4 py-2.5 text-left font-mono text-[13px] font-bold uppercase tracking-[.04em] text-ink transition-colors hover:bg-acc hover:text-k focus-visible:bg-acc focus-visible:text-k focus-visible:outline-none";

/**
 * The account corner of the navbar.
 *   logged out  a "Log in" pill that links to /login.
 *   logged in   a round button with the person's initial; it opens a small card with
 *               "My orders", "Dashboard" (admins only) and "Log out"
 * It only shows what it is given: user (the Firebase user or null), isAdmin and onLogout.
 */
export default function AccountMenu({ user, isAdmin = false, onLogout, className }) {
    const [open, setOpen] = useState(false);
    const root = useRef(null);
    const button = useRef(null);

    // close on Escape (focus goes back to the button) and on a click or tap outside
    useEffect(() => {
        if (!open) return;
        const onKey = (event) => {
            if (event.key === "Escape") {
                setOpen(false);
                button.current?.focus();
            }
        };
        const onPointer = (event) => {
            if (!root.current?.contains(event.target)) setOpen(false);
        };
        document.addEventListener("keydown", onKey);
        document.addEventListener("pointerdown", onPointer);
        return () => {
            document.removeEventListener("keydown", onKey);
            document.removeEventListener("pointerdown", onPointer);
        };
    }, [open]);

    if (!user) {
        return (
            <Link to="/login" className={cn(buttonVariants({ variant: "small" }), "flex-none", className)}>
                Log in
            </Link>
        );
    }

    const name = user.displayName || user.email || "Account";

    return (
        <div ref={root} className={cn("relative flex-none", className)}>
            <button
                ref={button}
                type="button"
                onClick={() => setOpen((value) => !value)}
                aria-expanded={open}
                aria-label={`Account: ${name}`}
                className={cn(roundButton, "font-display text-lg font-black uppercase leading-none")}
            >
                {name[0]}
            </button>
            {open && (
                <div className="absolute right-0 top-[calc(100%+10px)] z-40 min-w-[190px] overflow-hidden border-2.5 border-ink bg-card shadow-hard-sm">
                    <p className="truncate border-b-2 border-ink px-4 py-2.5 font-mono text-xs text-mute">{name}</p>
                    <Link to="/orders" onClick={() => setOpen(false)} className={ITEM}>
                        My orders
                    </Link>
                    {isAdmin && (
                        <Link to="/admin" onClick={() => setOpen(false)} className={ITEM}>
                            Dashboard
                        </Link>
                    )}
                    <button
                        type="button"
                        onClick={() => {
                            setOpen(false);
                            onLogout?.();
                        }}
                        className={ITEM}
                    >
                        Log out
                    </button>
                </div>
            )}
        </div>
    );
}