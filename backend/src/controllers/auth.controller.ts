import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { prisma } from '../utils/db';
import { signToken } from '../utils/jwt';
import { ConflictError, UnauthorizedError } from '../utils/errors';

// Why this file exists:
// This file houses the controller logic and Zod validation schemas for registration and login.
// Decoupling route paths from controller executions promotes modular testing, code reuse,
// and enforces clean separation between HTTP parsing and database core logic.

// ==========================================
// 1. Zod Validation Schemas
// ==========================================

// Schema used to validate user input on sign-up
export const registerSchema = z.object({
  body: z.object({
    username: z
      .string()
      .min(3, { message: 'Username must be at least 3 characters long' })
      .max(30, { message: 'Username cannot exceed 30 characters' })
      .regex(/^[a-zA-Z0-9_]+$/, { message: 'Username can only contain alphanumeric characters and underscores' }),
    email: z.string().email({ message: 'Invalid email address format' }),
    password: z.string().min(8, { message: 'Password must be at least 8 characters long' }),
  }),
});

// Schema used to validate user input on login
export const loginSchema = z.object({
  body: z.object({
    email: z.string().email({ message: 'Invalid email address format' }),
    password: z.string().min(1, { message: 'Password is required' }),
  }),
});

// ==========================================
// 2. Controller Handlers
// ==========================================

/**
 * Handles registering new users.
 * Processes data, hashes passwords, performs database unique audits, and returns a signed JWT.
 * 
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { username, email, password } = req.body;

    // 1. Check if email is already taken.
    // Querying database first avoids SQL index conflict crashes and yields readable error responses.
    const existingEmail = await prisma.user.findUnique({
      where: { email },
    });
    if (existingEmail) {
      throw new ConflictError('Email is already registered. Please try logging in.');
    }

    // 2. Check if username is already taken.
    const existingUsername = await prisma.user.findUnique({
      where: { username },
    });
    if (existingUsername) {
      throw new ConflictError('Username is already taken. Please choose another.');
    }

    // 3. Hash plain-text password using bcrypt.
    // We use a salt factor of 10, which provides a strong balance between security and processor load.
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // 4. Create the new user record in PostgreSQL
    const user = await prisma.user.create({
      data: {
        username,
        email,
        passwordHash,
      },
      select: {
        id: true,
        username: true,
        email: true,
        createdAt: true,
      },
    });

    // 5. Generate JWT access token signed for the new user ID
    const token = signToken({ id: user.id });

    // 6. Return response
    res.status(201).json({
      status: 'success',
      message: 'Registration successful',
      data: {
        token,
        user,
      },
    });
  } catch (error) {
    next(error); // Forward database or custom errors to the global error middleware
  }
};

/**
 * Handles user authentication.
 * Verifies email presence, compares bcrypt hashes, and returns a signed JWT token if correct.
 * 
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, password } = req.body;

    // 1. Find user by email. Retrieve passwordHash specifically to compare.
    const user = await prisma.user.findUnique({
      where: { email },
    });

    // 2. Audit check credentials.
    // If user is absent or comparison fails, return a generic 401 response.
    // Crucial industry practice: never expose whether email or password was the invalid field to deter brute-force.
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // 3. Generate JWT access token signed for the user ID
    const token = signToken({ id: user.id });

    // 4. Format user profile payload (sanitize the password hash)
    const userPayload = {
      id: user.id,
      username: user.username,
      email: user.email,
      createdAt: user.createdAt,
    };

    // 5. Return success details
    res.status(200).json({
      status: 'success',
      message: 'Login successful',
      data: {
        token,
        user: userPayload,
      },
    });
  } catch (error) {
    next(error);
  }
};
