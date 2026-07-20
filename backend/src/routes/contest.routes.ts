import { Router } from 'express';
import { getContests, getContestByPlatformAndId, listContestsSchema, getContestSchema } from '../controllers/contest.controller';
import { validate } from '../middleware/validate.middleware';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listContestsSchema), getContests);
router.get('/:platform/:platformContestId', validate(getContestSchema), getContestByPlatformAndId);

export default router;
