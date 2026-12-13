import { Link } from "react-router-dom";

// The "or" line between the form and the other ways in.
export function OrDivider() {
    return (
        <div className="my-4 mt-[22px] flex items-center gap-3 font-mono text-[11.5px] font-bold uppercase leading-[normal] tracking-[.14em] text-[#6b6660] before:flex-1 before:border-t-2 before:border-dashed before:border-[rgba(11,11,11,.35)] before:content-[''] after:flex-1 after:border-t-2 after:border-dashed after:border-[rgba(11,11,11,.35)] after:content-['']">
            or
        </div>
    );
}

// The demo account, drawn as a ticket stub.
export function DemoTicket({ onClick, disabled }) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className="ticket relative flex w-full items-center gap-3.5 rounded-lg bg-k px-4 py-3 text-left text-[#fffdf6] transition-[transform,background-color] duration-200 [transition-timing-function:cubic-bezier(.3,1.6,.5,1)] enabled:hover:-translate-y-0.5 enabled:hover:-rotate-[.8deg] enabled:hover:bg-[#1f1915] disabled:opacity-60"
        >
            <span className="flex-none -rotate-6 rounded bg-pri px-2 py-1 font-mono text-xs font-black leading-[normal] tracking-[.14em] text-k">DEMO</span>
            <span className="grid flex-1 gap-px border-l-2 border-dashed border-[rgba(255,253,246,.4)] pl-3.5">
                <b className="font-display text-[15.5px] font-extrabold leading-[normal]">Try the demo account</b>
                <small className="font-mono text-xs leading-[normal] text-[#d9d3cb]">No sign-up needed</small>
            </span>
            <span aria-hidden="true" className="font-display text-xl font-extrabold">&rarr;</span>
        </button>
    );
}

export function GoogleButton({ onClick, disabled }) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className="flex w-full items-center justify-center gap-3 rounded-pill border-2.5 border-k bg-[#fffdf6] px-5 py-[11px] font-display text-[15.5px] font-bold leading-[normal] text-k shadow-[3px_3px_0_#0b0b0b] transition-[transform,box-shadow] duration-100 enabled:hover:-translate-x-px enabled:hover:-translate-y-px enabled:hover:shadow-[4px_4px_0_#0b0b0b] enabled:active:translate-x-0.5 enabled:active:translate-y-0.5 enabled:active:shadow-[0_0_0_#0b0b0b] disabled:opacity-60"
        >
            <svg viewBox="0 0 48 48" aria-hidden="true" className="h-[22px] w-[22px] flex-none">
                <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
            </svg>
            Continue with Google
        </button>
    );
}

// "Browse as guest": the shop needs no account, only buying does.
export function GuestLink() {
    return (
        <div className="mt-[22px] border-t-2 border-dashed border-[rgba(11,11,11,.35)] pt-4 text-center">
            <Link
                to="/shop"
                className="border-b-2 border-current font-mono text-[13px] font-bold uppercase leading-[normal] tracking-[.06em] transition-[letter-spacing,color] duration-200 hover:tracking-[.09em] hover:text-[#b3311a]"
            >
                Browse as guest
            </Link>
            <p className="mx-auto mt-2 max-w-[34ch] font-serif text-[15px] italic leading-[1.4] text-[#6b6660]">
                Browse the shop without an account. You need to log in to buy.
            </p>
        </div>
    );
}