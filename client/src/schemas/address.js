import { z } from "zod";

// The checkout address form. Every input gives text; this checks it and cleans it up (a phone
// written "+91 98765 43210" becomes "9876543210", an empty second line becomes undefined). The limits
// mirror server/src/schemas/checkout.js; the server checks them again.

export const EMPTY_ADDRESS_FORM = Object.freeze({
    name: "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    pincode: "",
});

const required = (label, { min, max }) =>
    z
        .string()
        .trim()
        .min(1, `Enter ${label}`)
        .min(min, `${label[0].toUpperCase()}${label.slice(1)} must be at least ${min} characters`)
        .max(max, `${label[0].toUpperCase()}${label.slice(1)} can be at most ${max} characters`);

export const addressFormSchema = z.object({
    name: required("your name", { min: 2, max: 80 }),
    phone: z
        .string()
        .trim()
        .transform((value) => value.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, ""))
        .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number")),
    line1: required("your address", { min: 5, max: 120 }),
    line2: z
        .string()
        .trim()
        .max(120, "Address line 2 can be at most 120 characters")
        .transform((value) => value || undefined),
    city: required("your city", { min: 2, max: 60 }),
    state: required("your state", { min: 2, max: 60 }),
    pincode: z
        .string()
        .trim()
        .regex(/^[1-9]\d{5}$/, "Enter a 6-digit PIN code"),
});

/**
 * Field messages from a refused checkout, for showing under the right boxes: { pincode: "..." }.
 * A 400 lists the fields the server rejected. Returns {} for any other error (show its message in
 * a toast instead).
 */
export function addressErrorsFromApi(error) {
    if (error?.status !== 400 || !Array.isArray(error.details)) return {};
    const errors = {};
    for (const { path, message } of error.details) {
        const field = String(path).split(".")[0];
        if (field in EMPTY_ADDRESS_FORM && !(field in errors)) errors[field] = message;
    }
    return errors;
}