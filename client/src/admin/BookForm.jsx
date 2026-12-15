import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { CATEGORIES } from "@/constants";
import { bookFormSchema, fieldErrorsFromApi } from "@/schemas/book";
import { cn } from "@/lib/utils";
import { validateForm } from "@/utils/validateForm";

const INPUT =
    "w-full border-2.5 border-ink bg-card px-4 py-2.5 font-sans text-base font-medium leading-[normal] text-ink shadow-hard-sm placeholder:text-mute focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acc aria-[invalid=true]:border-bad";

// One labelled box: the label, the input (passed as children), a hint and the error message.
function Field({ name, label, hint, error, className, children }) {
    return (
        <div className={className}>
            <label htmlFor={`book-${name}`} className="mb-1.5 block font-mono text-xs font-bold uppercase leading-[normal] tracking-[.1em]">
                {label}
            </label>
            {children}
            {hint && !error && <p className="mt-1.5 font-mono text-xs leading-[normal] text-mute">{hint}</p>}
            {error && (
                <p id={`book-${name}-error`} className="mt-1.5 font-mono text-xs font-bold leading-[normal] text-bad">
                    {error}
                </p>
            )}
        </div>
    );
}

/**
 * The form for adding or editing a book.
 *   <BookForm initial={EMPTY_BOOK_FORM} submitLabel="Add book" onSubmit={(data) => createBook(data)} />
 * It checks the boxes with bookFormSchema and calls onSubmit with the API-ready body. onSubmit
 * returns a promise; if it fails, the server's messages go under the boxes they belong to (a
 * taken ISBN under ISBN), and anything else shows as a toast. Success is the page's job (leave).
 */
export default function BookForm({ initial, submitLabel, onSubmit }) {
    const [values, setValues] = useState(initial);
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);

    const set = (name, value) => {
        setValues((current) => ({ ...current, [name]: value }));
        // an old message goes as soon as the admin starts fixing that box
        setErrors((current) => (name in current ? { ...current, [name]: undefined } : current));
    };
    const focusFirst = (found) => {
        const first = Object.keys(values).find((name) => found[name]);
        if (first) document.getElementById(`book-${first}`)?.focus();
    };

    async function submit(event) {
        event.preventDefault();
        const { data, errors: found } = validateForm(bookFormSchema, values);
        if (found) {
            setErrors(found);
            focusFirst(found);
            return;
        }
        setSaving(true);
        try {
            await onSubmit(data);
        } catch (error) {
            const fromServer = fieldErrorsFromApi(error);
            if (Object.keys(fromServer).length) {
                setErrors(fromServer);
                focusFirst(fromServer);
            } else {
                toast.error(error.message || "Could not save the book");
            }
            setSaving(false);
        }
    }

    // props every text box shares
    const box = (name) => ({
        id: `book-${name}`,
        name,
        value: values[name],
        onChange: (event) => set(name, event.target.value),
        className: INPUT,
        "aria-invalid": errors[name] ? "true" : "false",
        "aria-describedby": errors[name] ? `book-${name}-error` : undefined,
    });

    return (
        <form noValidate onSubmit={submit} className="grid max-w-[860px] grid-cols-2 gap-x-6 gap-y-5 lt700:grid-cols-1">
            <Field name="title" label="Title" error={errors.title} className="col-span-2 lt700:col-span-1">
                <input {...box("title")} maxLength={200} />
            </Field>
            <Field name="authors" label="Authors" hint="Separate several with commas" error={errors.authors}>
                <input {...box("authors")} />
            </Field>
            <Field name="category" label="Category" error={errors.category}>
                <select {...box("category")}>
                    <option value="">Choose…</option>
                    {CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                            {category}
                        </option>
                    ))}
                </select>
            </Field>
            <Field name="description" label="Description" error={errors.description} className="col-span-2 lt700:col-span-1">
                <textarea {...box("description")} rows={5} maxLength={5000} />
            </Field>
            <Field name="price" label="Price (₹)" hint="In rupees, like 449 or 449.50" error={errors.price}>
                <input {...box("price")} inputMode="decimal" />
            </Field>
            <Field name="stock" label="Stock" hint="Copies on the shelf" error={errors.stock}>
                <input {...box("stock")} inputMode="numeric" />
            </Field>
            <Field name="coverUrl" label="Cover link" hint="Link to the cover picture" error={errors.coverUrl} className="col-span-2 lt700:col-span-1">
                <input {...box("coverUrl")} type="url" inputMode="url" />
            </Field>
            <Field name="subjects" label="Subjects" hint="Optional, separate with commas" error={errors.subjects} className="col-span-2 lt700:col-span-1">
                <input {...box("subjects")} />
            </Field>
            <Field name="readUrl" label="Free-read link" hint="Optional. Makes the book free to read" error={errors.readUrl}>
                <input {...box("readUrl")} type="url" inputMode="url" />
            </Field>
            <Field name="externalUrl" label="Web link" hint="Optional" error={errors.externalUrl}>
                <input {...box("externalUrl")} type="url" inputMode="url" />
            </Field>
            <Field name="isbn" label="ISBN" hint="Optional. 10 or 13 digits" error={errors.isbn}>
                <input {...box("isbn")} />
            </Field>
            <div className="grid grid-cols-2 gap-x-6">
                <Field name="pageCount" label="Pages" error={errors.pageCount}>
                    <input {...box("pageCount")} inputMode="numeric" />
                </Field>
                <Field name="publishedYear" label="Year" error={errors.publishedYear}>
                    <input {...box("publishedYear")} inputMode="numeric" />
                </Field>
            </div>

            <label className="col-span-2 flex items-center gap-3 font-display text-base font-bold lt700:col-span-1">
                <input
                    type="checkbox"
                    checked={values.isFeatured}
                    onChange={(event) => set("isFeatured", event.target.checked)}
                    className="h-5 w-5 accent-[rgb(var(--acc))]"
                />
                Feature this book on the home page
            </label>

            <div className={cn("col-span-2 flex flex-wrap items-center gap-5 lt700:col-span-1")}>
                <Button type="submit" disabled={saving}>
                    {saving ? "Saving…" : submitLabel}
                </Button>
                <Link to="/admin/books" className="border-b-2 border-current font-mono text-[13px] font-bold uppercase leading-[normal] tracking-[.05em] hover:text-hot">
                    Cancel
                </Link>
            </div>
        </form>
    );
}