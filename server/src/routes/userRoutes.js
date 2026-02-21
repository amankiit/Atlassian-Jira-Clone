import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { searchUsers, searchUsersValidation } from '../controllers/usersController.js';

const router = Router();

router.use(requireAuth);
router.get('/search', searchUsersValidation, validate, searchUsers);

export default router;
