"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate = void 0;
const zod_1 = require("zod");
// Why this file exists:
// Request validation ensures that requests conform to expected data formats (e.g. email checks, password length)
// before execution flows reach the controllers. This separates validation logic from database query logic.
// This higher-order middleware wraps around a Zod schema and runs check operations dynamically.
/**
 * Validates incoming Express requests against a Zod schema containing body, query, or params validation rules.
 * If validation fails, it forwards the error to next() (resulting in the errorHandler handling it).
 * If validation succeeds, fields are sanitized and typed, and control goes to the next controller handler.
 *
 * @param schema - Zod validation schema (e.g., z.object({ body: ... }))
 */
const validate = (schema) => {
    return async (req, _res, next) => {
        try {
            // Parse query, body, and route params using the provided schema.
            // safeParse or parse can be used. parse throws ZodError on failure, which our try/catch handles.
            const parsed = await schema.parseAsync({
                body: req.body,
                query: req.query,
                params: req.params,
            });
            // Assign sanitized, parsed inputs back to Express request so controllers use the validated data
            req.body = parsed.body;
            req.query = parsed.query;
            req.params = parsed.params;
            return next();
        }
        catch (error) {
            // If error is Zod validation failure, pass it directly to the global error middleware
            if (error instanceof zod_1.ZodError) {
                return next(error);
            }
            // Fail-safe for any non-zod operational failures inside validation routines
            return next(error);
        }
    };
};
exports.validate = validate;
