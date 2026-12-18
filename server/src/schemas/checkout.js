const { z } = require("zod");

// A trimmed string with a length range, e.g. text(2, 80, "Name").
const text = (min, max, label) =>
    z
        .string({ error: `${label} is required` })
        .trim()
        .min(min, `${label} must be at least ${min} characters`)
        .max(max, `${label} must be at most ${max} characters`);

// An Indian mobile number: 10 digits starting 6-9, written with or without +91 / 0 and spaces or
// dashes. It is stored as the bare 10 digits.
const phone = z
    .string({ error: "Phone is required" })
    .trim()
    .transform((value) => value.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, ""))
    .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number"));

// An Indian PIN code: 6 digits, the first of them not 0.
const pincode = z
    .string({ error: "PIN code is required" })
    .trim()
    .regex(/^[1-9]\d{5}$/, "Enter a 6-digit PIN code");

// Where an order is sent (the checkout form). strictObject: anything else in the body is an error.
const shippingAddressSchema = z.strictObject({
    name: text(2, 80, "Name"),
    phone,
    line1: text(5, 120, "Address"),
    line2: text(0, 120, "Address line 2").optional(), // may be left empty
    city: text(2, 60, "City"),
    state: text(2, 60, "State"),
    pincode,
});

// What the page got back from Razorpay after paying (the three values its payment window returns).
const razorpayId = (label) =>
    z.string({ error: `${label} is required` }).regex(/^[A-Za-z0-9_]{1,40}$/, `${label} is not valid`);
const paymentConfirmSchema = z.strictObject({
    razorpayOrderId: razorpayId("Razorpay order id"),
    razorpayPaymentId: razorpayId("Razorpay payment id"),
    razorpaySignature: z.string({ error: "Signature is required" }).regex(/^[a-f0-9]{64}$/i, "Signature is not valid"),
});

module.exports = { shippingAddressSchema, paymentConfirmSchema };