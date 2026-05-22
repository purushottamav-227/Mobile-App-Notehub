import { Router } from 'express';
import {
  createNote,
  incrementDownload,
  incrementLike,
  listApprovedNotes,
  listMyNotes,
  listSubjects
} from '../controllers/noteController';
import { requireAuth, requireRole } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

router.get('/', asyncHandler(listApprovedNotes));
router.get('/subjects', asyncHandler(listSubjects));
router.post('/', requireAuth, requireRole('user', 'admin'), asyncHandler(createNote));
router.get('/me', requireAuth, requireRole('user', 'admin'), asyncHandler(listMyNotes));
router.patch('/:id/download', requireAuth, requireRole('user', 'admin'), asyncHandler(incrementDownload));
router.patch('/:id/like', requireAuth, requireRole('user', 'admin'), asyncHandler(incrementLike));

export default router;
