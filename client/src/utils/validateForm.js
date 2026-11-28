/**
 * Checks form values against a Zod schema.
 * Returns { data, errors }: data is the cleaned values (or null), errors maps each field name
 * to its first message (or is null when everything is valid).
 */
export function validateForm(schema, values) {
    const result = schema.safeParse(values);
    if (result.success) return { data: result.data, errors: null };

    const errors = {};
    for (const issue of result.error.issues) {
        const field = issue.path[0];
        if (field !== undefined && !(field in errors)) errors[field] = issue.message;
    }
    return { data: null, errors };
}