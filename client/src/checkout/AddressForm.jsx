import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Field, INPUT } from "@/components/ui/field";
import { addressErrorsFromApi, addressFormSchema, EMPTY_ADDRESS_FORM } from "@/schemas/address";
import { validateForm } from "@/utils/validateForm";

/**
 * Where the books are sent: the checkout address form.
 *   <AddressForm submitLabel="Pay ₹499" onSubmit={(address) => payForCart(address)} />
 * It checks the boxes with addressFormSchema and calls onSubmit with the API-ready address.
 * onSubmit returns a promise; if it fails, the server's messages go under the boxes they belong to
 * and anything else shows as a toast. The button stays locked while onSubmit runs, and after it
 * succeeds (the page moves on), so a double click cannot pay twice. Pass `initial` to prefill.
 */
export default function AddressForm({ initial = EMPTY_ADDRESS_FORM, submitLabel, onSubmit }) {
    const [values, setValues] = useState(initial);
    const [errors, setErrors] = useState({});
    const [busy, setBusy] = useState(false);

    const set = (name, value) => {
        setValues((current) => ({ ...current, [name]: value }));
        setErrors((current) => (name in current ? { ...current, [name]: undefined } : current));
    };
    const focusFirst = (found) => {
        const first = Object.keys(values).find((name) => found[name]);
        if (first) document.getElementById(`address-${first}`)?.focus();
    };

    async function submit(event) {
        event.preventDefault();
        const { data, errors: found } = validateForm(addressFormSchema, values);
        if (found) {
            setErrors(found);
            focusFirst(found);
            return;
        }
        setBusy(true);
        try {
            await onSubmit(data);
        } catch (error) {
            const fromServer = addressErrorsFromApi(error);
            if (Object.keys(fromServer).length) {
                setErrors(fromServer);
                focusFirst(fromServer);
            } else {
                toast.error(error.message || "Could not start your payment");
            }
        }
        setBusy(false);
    }

    const box = (name, extra) => ({
        id: `address-${name}`,
        name,
        value: values[name],
        onChange: (event) => set(name, event.target.value),
        className: INPUT,
        "aria-invalid": errors[name] ? "true" : "false",
        "aria-describedby": errors[name] ? `address-${name}-error` : undefined,
        ...extra,
    });
    const field = { idPrefix: "address" };

    return (
        <form noValidate onSubmit={submit} className="grid grid-cols-2 gap-x-6 gap-y-5 lt700:grid-cols-1">
            <Field {...field} name="name" label="Full name" error={errors.name}>
                <input {...box("name", { autoComplete: "name", maxLength: 80 })} />
            </Field>
            <Field {...field} name="phone" label="Mobile number" hint="10 digits, we call only about the delivery" error={errors.phone}>
                <input {...box("phone", { autoComplete: "tel", inputMode: "tel" })} />
            </Field>
            <Field {...field} name="line1" label="Address" error={errors.line1} className="col-span-2 lt700:col-span-1">
                <input {...box("line1", { autoComplete: "address-line1", maxLength: 120 })} />
            </Field>
            <Field {...field} name="line2" label="Address line 2" hint="Optional: flat, landmark" error={errors.line2} className="col-span-2 lt700:col-span-1">
                <input {...box("line2", { autoComplete: "address-line2", maxLength: 120 })} />
            </Field>
            <Field {...field} name="city" label="City" error={errors.city}>
                <input {...box("city", { autoComplete: "address-level2", maxLength: 60 })} />
            </Field>
            <Field {...field} name="state" label="State" error={errors.state}>
                <input {...box("state", { autoComplete: "address-level1", maxLength: 60 })} />
            </Field>
            <Field {...field} name="pincode" label="PIN code" error={errors.pincode}>
                <input {...box("pincode", { autoComplete: "postal-code", inputMode: "numeric", maxLength: 6 })} />
            </Field>
            <div className="col-span-2 lt700:col-span-1">
                <Button type="submit" disabled={busy}>
                    {busy ? "Please wait…" : submitLabel}
                </Button>
            </div>
        </form>
    );
}