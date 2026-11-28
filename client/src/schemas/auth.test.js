import { describe, it, expect } from "vitest";
import { validateForm } from "../utils/validateForm";
import { loginSchema, signupSchema } from "./auth";

describe("loginSchema", () => {
    it("accepts a valid email and any non-empty password, and trims the email", () => {
        const { data, errors } = validateForm(loginSchema, {
            email: "  reader@example.com ",
            password: "x",
        });

        expect(errors).toBeNull();
        expect(data).toEqual({ email: "reader@example.com", password: "x" });
    });

    it("asks for both fields when they are empty", () => {
        const { data, errors } = validateForm(loginSchema, { email: "", password: "" });

        expect(data).toBeNull();
        expect(errors).toEqual({ email: "Enter your email", password: "Enter your password" });
    });

    it("treats a spaces-only email as empty", () => {
        const { errors } = validateForm(loginSchema, { email: "   ", password: "x" });
        expect(errors).toEqual({ email: "Enter your email" });
    });

    it("rejects a malformed email with its own message", () => {
        for (const email of ["reader", "reader@", "@example.com", "a b@example.com"]) {
            const { errors } = validateForm(loginSchema, { email, password: "x" });
            expect(errors, email).toEqual({ email: "Enter a valid email" });
        }
    });

    it("does not trim the password", () => {
        const { data } = validateForm(loginSchema, { email: "a@b.co", password: " pw " });
        expect(data.password).toBe(" pw ");
    });
});

describe("signupSchema", () => {
    it("accepts a password of 6 characters", () => {
        const { data, errors } = validateForm(signupSchema, {
            email: "new@example.com",
            password: "abcdef",
        });

        expect(errors).toBeNull();
        expect(data.password).toBe("abcdef");
    });

    it("rejects a 5 character password", () => {
        const { errors } = validateForm(signupSchema, { email: "new@example.com", password: "abcde" });
        expect(errors).toEqual({ password: "Password must be at least 6 characters" });
    });

    it("reports the email and password problems together", () => {
        const { errors } = validateForm(signupSchema, { email: "nope", password: "abc" });
        expect(errors).toEqual({
            email: "Enter a valid email",
            password: "Password must be at least 6 characters",
        });
    });
});

describe("validateForm", () => {
    it("keeps only the first message for each field", () => {
        const { errors } = validateForm(signupSchema, { email: "", password: "" });
        expect(Object.keys(errors)).toEqual(["email", "password"]);
        expect(errors.email).toBe("Enter your email");
    });

    it("ignores fields the schema does not know", () => {
        const { data } = validateForm(loginSchema, { email: "a@b.co", password: "x", extra: 1 });
        expect(data).toEqual({ email: "a@b.co", password: "x" });
    });
});