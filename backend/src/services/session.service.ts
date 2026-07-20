import { Platform } from '@prisma/client';
import {
  createSession,
  findSessionById,
  updateSession,
  findSessionsByUser,
  FindSessionsOptions,
  findConflictingSession,
} from '../repositories/session.repository';
import { upsertProblem } from '../repositories/problem.repository';
import {
  NotFoundError,
  BadRequestError,
  ForbiddenError,
} from '../utils/errors';

export interface StartSessionInput {
  userId: string;
  platform: Platform;
  platformProblemId: string;
  slug: string;
  title: string;
  url: string;
  difficulty: string;
  startTime: Date;
  contestId?: string;
  acceptanceRate?: number;
}

export interface EndSessionInput {
  userId: string;
  sessionId: string;
  endTime: Date;
}

export interface UpdateSessionDetailsInput {
  userId: string;
  sessionId: string;
  accepted?: boolean;
  submissionCount?: number;
  language?: string;
}

export interface ListSessionsInput {
  userId: string;
  page: number;
  limit: number;
  sortBy: 'startTime' | 'durationSeconds';
  sortOrder: 'asc' | 'desc';
  platform?: Platform;
  difficulty?: string;
  slug?: string;
  accepted?: boolean;
}

export const startSessionService = async (input: StartSessionInput) => {
  // Idempotency check: if a session was just started within 60 seconds, return it
  const existingSession = await findConflictingSession(input.userId, input.platformProblemId, input.startTime);
  if (existingSession) {
    return { session: existingSession, problem: null }; // Omit problem details to save a query if possible
  }

  const problem = await upsertProblem({
    platform: input.platform,
    platformProblemId: input.platformProblemId,
    slug: input.slug,
    title: input.title,
    url: input.url,
    difficulty: input.difficulty,
    contestId: input.contestId,
    acceptanceRate: input.acceptanceRate,
  });

  const session = await createSession({
    userId: input.userId,
    problemId: problem.id,
    platform: input.platform,
    startTime: input.startTime,
    contestId: input.contestId,
  });

  return { session, problem };
};

export const updateSessionService = async (input: UpdateSessionDetailsInput) => {
  const session = await findSessionById(input.sessionId);

  if (!session) {
    throw new NotFoundError(`Session "${input.sessionId}" not found`);
  }
  if (session.userId !== input.userId) {
    throw new ForbiddenError('You do not have permission to update this session');
  }

  const updated = await updateSession(input.sessionId, {
    accepted: input.accepted,
    submissionCount: input.submissionCount,
    language: input.language,
  });

  return updated;
};

export const endSessionService = async (input: EndSessionInput) => {
  const session = await findSessionById(input.sessionId);

  if (!session) {
    throw new NotFoundError(`Session "${input.sessionId}" not found`);
  }

  if (session.userId !== input.userId) {
    throw new ForbiddenError('You do not have permission to end this session');
  }

  if (session.endTime !== null) {
    throw new BadRequestError('This session has already been ended');
  }

  if (input.endTime <= session.startTime) {
    throw new BadRequestError(
      `endTime must be after startTime (startTime was ${session.startTime.toISOString()})`
    );
  }

  const durationSeconds = Math.floor(
    (input.endTime.getTime() - session.startTime.getTime()) / 1000
  );

  const updated = await updateSession(input.sessionId, {
    endTime: input.endTime,
    durationSeconds,
  });

  return updated;
};

export const listSessionsService = async (input: ListSessionsInput) => {
  const options: FindSessionsOptions = {
    userId: input.userId,
    page: input.page,
    limit: input.limit,
    sortBy: input.sortBy,
    sortOrder: input.sortOrder,
    platform: input.platform,
    difficulty: input.difficulty,
    slug: input.slug,
    accepted: input.accepted,
  };

  const { total, sessions } = await findSessionsByUser(options);

  const totalPages = Math.ceil(total / input.limit);
  const hasNextPage = input.page < totalPages;
  const hasPreviousPage = input.page > 1;

  return {
    sessions,
    pagination: {
      total,
      page: input.page,
      limit: input.limit,
      totalPages,
      hasNextPage,
      hasPreviousPage,
    },
  };
};

export const getSessionByIdService = async (sessionId: string, userId: string) => {
  const session = await findSessionById(sessionId);

  if (!session) {
    throw new NotFoundError(`Session "${sessionId}" not found`);
  }

  if (session.userId !== userId) {
    throw new ForbiddenError('You do not have access to this session');
  }

  return session;
};
