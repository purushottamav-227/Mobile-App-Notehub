import { Router } from 'express';
import {
  createSubject,
  deleteUser,
  listAdminNotes,
  listUsers,
  removeSubject,
  renameSubject,
  updateNoteStatus
} from '../controllers/noteController';
import { requireAuth, requireRole } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();

router.use(requireAuth, requireRole('admin'));
router.get('/notes', asyncHandler(listAdminNotes));
router.patch('/notes/:id/status', asyncHandler(updateNoteStatus));
router.get('/users', asyncHandler(listUsers));
router.delete('/users/:id', asyncHandler(deleteUser));
router.post('/subjects', asyncHandler(createSubject));
router.patch('/subjects/:name', asyncHandler(renameSubject));
router.delete('/subjects/:name', asyncHandler(removeSubject));

export default router;
