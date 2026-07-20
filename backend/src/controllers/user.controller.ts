import { Request, Response, NextFunction } from 'express';
import { prisma } from '../utils/db';
import { NotFoundError } from '../utils/errors';

// Why this file exists:
// This file contains controller methods for managing user records (/api/users/*).
// Decoupling route setups from data fetching keeps codebase neat and supports modular test routines.

/**
 * Retrieves profile information for the authenticated user making the request.
 * Excludes the user's password hash from database queries as a security precaution.
 * 
 * @route   GET /api/users/me
 * @access  Private (Requires JWT token authentication)
 */
export const getMe = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // 1. Retrieve the authenticated user's ID from req.user (appended by requireAuth middleware)
    const userId = req.user?.id;

    // Safety guard: If auth middleware failed to supply req.user.id for some reason, throw immediately
    if (!userId) {
      throw new NotFoundError('User context not found in request state');
    }

    // 2. Query Postgres database to find the user profile.
    // Explicitly SELECT only safe fields, ensuring we NEVER pull password hashes into memory.
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // 3. If the user record is absent in postgres, return a 404
    if (!user) {
      throw new NotFoundError('User profile does not exist in our system');
    }

    // 4. Return user profile JSON
    res.status(200).json({
      status: 'success',
      data: {
        user,
      },
    });
  } catch (error) {
    next(error); // Forward any database or runtime exceptions to error handler middleware
  }
};
