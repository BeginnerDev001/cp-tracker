"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const zod_1 = require("zod");
// Why this file exists:
// During application boot, we need to guarantee that all required environment variables are set
// and contain valid data types (e.g. PORT must be a number, DATABASE_URL must be a string).
// Checking this immediately at startup prevents silent, hard-to-debug failures later in the lifecycle.
// 1. Load the environment variables from the .env file.
// We resolve the absolute path to ensure the file is found regardless of where the node command was executed.
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, '../../.env') });
// 2. Define the schema for environment variables using Zod.
// This enforces strict types and custom validations at startup.
const envSchema = zod_1.z.object({
    PORT: zod_1.z.coerce.number().default(5000), // Coerce strings into numbers, default to 5000 if absent
    NODE_ENV: zod_1.z.enum(['development', 'production', 'test']).default('development'),
    DATABASE_URL: zod_1.z.string().url({ message: 'DATABASE_URL must be a valid connection URL' }),
    JWT_SECRET: zod_1.z.string().min(8, { message: 'JWT_SECRET must be at least 8 characters long' }),
    JWT_EXPIRES_IN: zod_1.z.string().default('7d'),
});
// 3. Attempt to parse process.env using the Zod schema.
const parsedEnv = envSchema.safeParse(process.env);
// If validation fails, log formatting details and terminate the process.
if (!parsedEnv.success) {
    console.error('❌ Invalid environment configuration:');
    console.error(JSON.stringify(parsedEnv.error.format(), null, 2));
    process.exit(1); // Terminate process immediately with exit code 1 (failure)
}
// 4. Export the validated and strongly-typed environment variables.
// The rest of the application will import from this file instead of accessing process.env directly.
exports.env = parsedEnv.data;
