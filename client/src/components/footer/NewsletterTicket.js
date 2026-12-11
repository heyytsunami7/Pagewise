import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * The "Book news" email ticket in the footer: a cream strip with notched ends, a dashed divider
 * and a Join button, tilted a little, with a handwritten note under it.
 *   <NewsletterTicket onSubscribe={(email) => api.subscribe(email)} />
 * onSubscribe gets the email and must return a promise. If it rejects, its message is shown.
 * Without onSubscribe the ticket is switched off and says so, so nobody signs up into nothing.
 */
export default function NewsletterTicket({ onSubscribe, className }) {
    const [email, setEmail] = useState("");
    const [state, setState] = useState({ status: "idle", message: "" });
    const sending = state.status === "sending";

    async function submit(event) {
        event.preventDefault();
        const address = email.trim();
        if (!address || !onSubscribe || sending) return;
        setState({ status: "sending", message: "" });
        try {
            await onSubscribe(address);
            setEmail("");
            setState({ status: "done", message: "Thanks! Check your inbox." });
        } catch (error) {
            setState({ status: "error", message: error?.message || "Could not sign you up. Try again." });
        }
    }

    return (
        <div className={cn("relative", className)}>
            <span
                aria-hidden="true"
                className="pointer-events-none absolute left-[30px] top-24 flex -rotate-[4deg] items-center gap-1 whitespace-nowrap font-hand text-[21px] font-semibold leading-none text-pri lt900:hidden"
            >
                <svg viewBox="0 0 62 34" className="w-10 rotate-[80deg] overflow-visible fill-none stroke-current stroke-[2.6] [stroke-linecap:round] [stroke-linejoin:round]">
                    <path d="M58 24C44 6 22 4 4 16M4 16l12-1M4 16l4-11" />
                </svg>
                one letter a month, promise
            </span>
            <form onSubmit={submit} className="ticket mt-2 flex -rotate-1 rounded-md bg-c text-k">
                <input
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    disabled={!onSubscribe}
                    placeholder="you@example.com"
                    aria-label="Email address"
                    maxLength={254}
                    className="min-w-0 flex-1 border-0 bg-transparent px-[18px] py-3 text-base text-k outline-none placeholder:text-[#8f8a83] focus-visible:bg-[rgba(255,90,54,.12)]"
                />
                <button
                    type="submit"
                    disabled={!onSubscribe || sending}
                    className="border-0 border-l-2 border-dashed border-k bg-transparent px-[22px] font-display text-[13px] font-extrabold text-k disabled:opacity-45"
                >
                    Join
                </button>
            </form>
            <p role="status" className="mt-2.5 min-h-6 max-w-[34ch] text-[#b9b3ab]">
                {onSubscribe ? state.message : "The letter is not open yet."}
            </p>
        </div>
    );
}