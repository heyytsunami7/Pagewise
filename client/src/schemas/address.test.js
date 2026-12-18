import { describe, it, expect } from "vitest";
import { addressFormSchema, addressErrorsFromApi, EMPTY_ADDRESS_FORM } from "./address";
import { validateForm } from "@/utils/validateForm";

const filled = {
    name: "Asha Rao",
    phone: "98765 43210",
    line1: "12 Library Lane",
    line2: "",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411001",
};

describe("addressFormSchema", () => {
    it("cleans a filled form into what the API wants", () => {
        const { data, errors } = validateForm(addressFormSchema, filled);
        expect(errors).toBeNull();
        expect(data).toEqual({ name: "Asha Rao", phone: "9876543210", line1: "12 Library Lane", line2: undefined, city: "Pune", state: "Maharashtra", pincode: "411001" });
    });

    it("keeps a second line when there is one, and trims every box", () => {
        const { data } = validateForm(addressFormSchema, { ...filled, name: "  Asha Rao ", line2: " Near the park " });
        expect(data.name).toBe("Asha Rao");
        expect(data.line2).toBe("Near the park");
    });

    it("accepts a phone number however it is written", () => {
        for (const phone of ["9876543210", "+91 98765 43210", "91-9876543210", "098765 43210"]) {
            expect(validateForm(addressFormSchema, { ...filled, phone }).data.phone).toBe("9876543210");
        }
    });

    it("says what is wrong with each empty box", () => {
        const { errors } = validateForm(addressFormSchema, EMPTY_ADDRESS_FORM);
        expect(errors).toEqual({
            name: "Enter your name",
            phone: "Enter a 10-digit Indian mobile number",
            line1: "Enter your address",
            city: "Enter your city",
            state: "Enter your state",
            pincode: "Enter a 6-digit PIN code",
        });
    });

    it("rejects a phone that is not an Indian mobile number, and a PIN code that is not 6 digits", () => {
        for (const phone of ["5876543210", "12345", "abcdefghij"]) {
            expect(validateForm(addressFormSchema, { ...filled, phone }).errors.phone).toBe("Enter a 10-digit Indian mobile number");
        }
        for (const pincode of ["011001", "41100", "4110011", "41100a"]) {
            expect(validateForm(addressFormSchema, { ...filled, pincode }).errors.pincode).toBe("Enter a 6-digit PIN code");
        }
    });

    it("rejects text that is too short or too long", () => {
        expect(validateForm(addressFormSchema, { ...filled, name: "A" }).errors.name).toBe("Your name must be at least 2 characters");
        expect(validateForm(addressFormSchema, { ...filled, line1: "x".repeat(121) }).errors.line1).toBe("Your address can be at most 120 characters");
        expect(validateForm(addressFormSchema, { ...filled, line2: "x".repeat(121) }).errors.line2).toBe("Address line 2 can be at most 120 characters");
    });
});

describe("addressErrorsFromApi", () => {
    it("maps the server's field errors onto the form's boxes, first message for each", () => {
        const error = { status: 400, details: [{ path: "pincode", message: "Enter a 6-digit PIN code" }, { path: "pincode", message: "later" }, { path: "phone", message: "bad phone" }, { path: "country", message: "unknown" }] };
        expect(addressErrorsFromApi(error)).toEqual({ pincode: "Enter a 6-digit PIN code", phone: "bad phone" });
    });

    it("gives nothing for any other error", () => {
        expect(addressErrorsFromApi({ status: 409, details: { lines: [] } })).toEqual({});
        expect(addressErrorsFromApi({ status: 400, details: null })).toEqual({});
        expect(addressErrorsFromApi(new Error("offline"))).toEqual({});
        expect(addressErrorsFromApi(null)).toEqual({});
    });
});