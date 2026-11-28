import { z } from "zod";

const email = z.string().trim().min(1, "Enter your email").pipe(z.email("Enter a valid email"));

export const loginSchema = z.object({
    email,
    password: z.string().min(1, "Enter your password"),
});

// Firebase rejects passwords shorter than 6 characters, so say so before sending.
export const signupSchema = z.object({
    email,
    password: z.string().min(6, "Password must be at least 6 characters"),
});