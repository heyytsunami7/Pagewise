import { Link } from "react-router-dom";
import inkLogo from "@/assets/logo/pagewise-wordmark-ink.png";
import creamLogo from "@/assets/logo/pagewise-wordmark-cream.png";
import BookCover from "@/components/book/BookCover";
import Contours from "@/components/Contours";
import Halftone from "@/components/Halftone";
import ThemeToggle from "@/components/nav/ThemeToggle";
import { AUTH_CONTOURS } from "@/utils/contours";

// Three covers for the shelf on the left. Their look comes from the id, so it never changes.
const SHELF = [
    { _id: "auth-shelf-1", title: "Piranesi", authors: ["Susanna Clarke"], left: "30%", rotate: -14, drop: 30, z: 1 },
    { _id: "auth-shelf-2", title: "Atomic Habits", authors: ["James Clear"], left: "42%", rotate: 0, drop: 0, z: 3 },
    { _id: "auth-shelf-3", title: "Maus", authors: ["Art Spiegelman"], left: "54%", rotate: 14, drop: 30, z: 2 },
];

/**
 * The page around the login and sign-up cards (Login v8): a slim navbar with a way back to the
 * shop and the theme switch, then a tinted page of contour lines and drifting dots with a
 * welcome on the left and the borrower's card (children) on the right.
 *   <AuthShell title={<>Welcome back, <em className="wavy-hero">reader.</em></>} lede="...">
 *     <BorrowerCard ...>
 *   </AuthShell>
 */
export default function AuthShell({ title, lede, note, children }) {
    return (
        <div className="flex min-h-screen flex-col">
            <header className="sticky top-0 z-30 border-b-2.5 border-ink bg-paper pt-[env(safe-area-inset-top,0px)]">
                <div className="mx-auto flex h-[68px] max-w-wrap items-center gap-5 px-6 lt520:gap-3">
                    <Link to="/" aria-label="Pagewise home" className="flex items-center">
                        <img src={inkLogo} alt="" className="block h-[34px] w-auto dark:hidden" />
                        <img src={creamLogo} alt="" className="hidden h-[34px] w-auto dark:block" />
                    </Link>
                    <Link
                        to="/shop"
                        className="ml-auto border-b-2 border-current font-mono text-[13px] font-bold uppercase tracking-[.05em] transition-[color,letter-spacing] duration-200 hover:tracking-[.08em] hover:text-hot lt520:text-[11.5px]"
                    >
                        &larr; Back to the shop
                    </Link>
                    <ThemeToggle />
                </div>
            </header>

            <main className="relative isolate flex-1 overflow-hidden bg-tint">
                <Contours preset={AUTH_CONTOURS} className="-z-[2]" />
                <Halftone variant="auth" />
                <div className="mx-auto grid min-h-[calc(100vh-70px)] max-w-wrap grid-cols-[1fr_minmax(0,500px)] items-center gap-14 px-6 pb-[90px] pt-16 lt900:min-h-0 lt900:grid-cols-1 lt900:gap-[34px] lt900:px-5 lt900:pb-20 lt900:pt-10">
                    <section className="relative lt900:text-center">
                        <span className="mb-2.5 block font-serif text-[22px] font-semibold italic leading-[normal] tracking-[.02em] text-hot before:mr-2.5 before:inline-block before:h-0.5 before:w-7 before:bg-current before:align-middle before:content-[''] lt900:before:hidden">
                            Interlude
                        </span>
                        <h1 className="mb-[18px] font-display text-[clamp(48px,6vw,88px)] font-black leading-[.92] tracking-[-.04em]">{title}</h1>
                        <p className="max-w-[36ch] font-serif text-xl italic leading-[1.4] text-mute lt900:mx-auto">{lede}</p>

                        <div aria-hidden="true" className="relative mt-9 h-[270px] overflow-hidden pt-4 lt900:hidden">
                            {SHELF.map(({ left, rotate, drop, z, ...book }, i) => (
                                <div
                                    key={book._id}
                                    style={{ left, "--r": `${rotate}deg`, "--y": `${drop}px`, zIndex: z }}
                                    className="absolute bottom-0 -ml-[75px] w-[150px] origin-[50%_160%] transition-transform duration-[350ms] ease-[cubic-bezier(.3,1.4,.5,1)] [transform:translateY(var(--y))_rotate(var(--r))] hover:[transform:translateY(calc(var(--y)-26px))_rotate(var(--r))] motion-reduce:transition-none"
                                >
                                    <span className={`washi washi-sm ${["", "washi-2", "washi-3"][i]}`} />
                                    <BookCover book={book} decorative />
                                </div>
                            ))}
                        </div>
                        <div aria-hidden="true" className="plank relative z-[6] !-mx-2 !mb-0 lt900:hidden" />
                        {note && (
                            <span
                                aria-hidden="true"
                                className="pointer-events-none absolute -right-1.5 bottom-[236px] z-[7] flex w-40 -rotate-6 flex-col-reverse items-start gap-1.5 font-hand text-[22px] font-semibold leading-[1.05] text-hot lt1000:hidden"
                            >
                                {note}
                                <svg viewBox="0 0 62 34" className="h-[30px] w-[54px] -scale-x-100 -rotate-[20deg] fill-none stroke-current stroke-[2.6] [stroke-linecap:round] [stroke-linejoin:round]">
                                    <path d="M2 26C16 8 38 4 56 16M56 16l-12-1M56 16l-4-11" />
                                </svg>
                            </span>
                        )}
                    </section>

                    {children}
                </div>
            </main>
        </div>
    );
}