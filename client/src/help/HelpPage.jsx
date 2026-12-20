import { usePageTitle } from "@/hooks/usePageTitle";
import { HELP_PAGES, ISSUES_URL } from "./helpPages";

/**
 * One of the footer's help pages: a title, an intro and a few sections.
 *   <HelpPage page="shipping" />     page is "shipping", "returns" or "contact" (see helpPages.js)
 * The contact page also links to the project's GitHub issues.
 */
export default function HelpPage({ page }) {
    const { title, intro, sections } = HELP_PAGES[page];
    usePageTitle(title);
    return (
        <div className="mx-auto max-w-[760px] px-6 py-14">
            <h1 className="font-display text-[clamp(34px,4.6vw,58px)] font-black leading-[.98] tracking-[-.035em]">{title}</h1>
            <p className="mt-3 font-serif text-lg italic text-mute">{intro}</p>
            <div className="mt-10 grid gap-8">
                {sections.map(({ heading, text }) => (
                    <section key={heading}>
                        <h2 className="font-display text-2xl font-extrabold leading-tight">{heading}</h2>
                        <p className="mt-2 max-w-[62ch] leading-relaxed">{text}</p>
                    </section>
                ))}
                {page === "contact" && (
                    <a href={ISSUES_URL} target="_blank" rel="noreferrer" className="w-fit border-b-2 border-current font-mono text-[13px] font-bold uppercase leading-[normal] tracking-[.05em] hover:text-hot">
                        Open an issue on GitHub &rarr;
                    </a>
                )}
            </div>
        </div>
    );
}
