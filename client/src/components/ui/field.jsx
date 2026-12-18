// The look of a form text box (used with {...box} props in the admin and checkout forms).
export const INPUT =
    "w-full border-2.5 border-ink bg-card px-4 py-2.5 font-sans text-base font-medium leading-[normal] text-ink shadow-hard-sm placeholder:text-mute focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acc aria-[invalid=true]:border-bad";

/**
 * One labelled box: the label, the input (passed as children), a hint and the error message.
 *   <Field name="title" label="Title" error={errors.title}><input id="book-title" className={INPUT} /></Field>
 * The input's id must be `${idPrefix}-${name}`; the error message gets the id `${idPrefix}-${name}-error`
 * (point the input's aria-describedby at it). A hint shows only while there is no error.
 */
export function Field({ name, idPrefix = "book", label, hint, error, className, children }) {
    return (
        <div className={className}>
            <label htmlFor={`${idPrefix}-${name}`} className="mb-1.5 block font-mono text-xs font-bold uppercase leading-[normal] tracking-[.1em]">
                {label}
            </label>
            {children}
            {hint && !error && <p className="mt-1.5 font-mono text-xs leading-[normal] text-mute">{hint}</p>}
            {error && (
                <p id={`${idPrefix}-${name}-error`} className="mt-1.5 font-mono text-xs font-bold leading-[normal] text-bad">
                    {error}
                </p>
            )}
        </div>
    );
}