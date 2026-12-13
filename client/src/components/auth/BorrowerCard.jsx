import { cn } from "@/lib/utils";

/**
 * The library "borrower's card" the login and sign-up forms are written on (Login v8): a butter
 * card with ruled lines, a punched hole, a bookmark ribbon and a header strip.
 *   <BorrowerCard title="Log in" sub="Sign the card to borrow, buy and keep your list." stamp="Welcome back" stamped={done} shake={wrong} onShakeEnd={...}>
 * stamped makes the red stamp thud onto the card. shake wobbles the card (a wrong password).
 */
export default function BorrowerCard({ title, titleId, sub, stamp, stamped = false, shake = false, onShakeEnd, children }) {
    return (
        <div className="relative [filter:drop-shadow(0_18px_24px_rgba(0,0,0,.22))]">
            <div
                onAnimationEnd={(event) => event.target === event.currentTarget && onShakeEnd?.()}
                className={cn(
                    "relative -rotate-[.6deg] border-2.5 border-k bg-[#efe9df] pb-[30px] pl-[58px] pr-[34px] pt-[26px] text-k dark:bg-[#e4dccd]",
                    "[background-image:repeating-linear-gradient(transparent_0_31px,rgba(11,11,11,.08)_31px_32px)]",
                    "before:absolute before:left-5 before:top-6 before:h-[18px] before:w-[18px] before:rounded-full before:bg-tint before:shadow-[inset_0_2px_3px_rgba(0,0,0,.45)] before:content-['']",
                    "lt520:pb-[26px] lt520:pl-11 lt520:pr-5 lt520:pt-6 lt520:before:left-3.5",
                    shake && "shake",
                )}
            >
                {/* the bookmark ribbon */}
                <span aria-hidden="true" className="absolute right-[30px] top-[-6px] z-[3] h-[92px] w-6 drop-shadow-[0_3px_2px_rgba(0,0,0,.25)] lt520:right-[18px] lt520:h-[76px] lt520:w-5">
                    <i className="relative block h-full w-full bg-pri [clip-path:polygon(0_0,100%_0,100%_100%,50%_84%,0_100%)] after:absolute after:bottom-4 after:left-1/2 after:top-0 after:border-l-[1.5px] after:border-dashed after:border-[rgba(11,11,11,.3)] after:content-['']" />
                </span>
                <div className="flex justify-between pr-11 font-mono text-[11.5px] font-medium uppercase leading-[normal] tracking-[.1em] text-[#6b6660] lt520:pr-[34px]">
                    <span>Borrower&apos;s card</span>
                    <span>Pagewise</span>
                </div>
                <h2 id={titleId} className="mb-0.5 mt-1.5 font-display text-[40px] font-black leading-none tracking-[-.03em] lt520:text-[34px]">
                    {title}
                </h2>
                <p className="mb-[22px] font-serif text-[17px] italic leading-[1.35] text-[#6b6660]">{sub}</p>
                {stamp && (
                    <span aria-hidden="true" className={cn("card-stamp", stamped && "card-stamp-on")}>
                        {stamp}
                    </span>
                )}
                {children}
            </div>
        </div>
    );
}