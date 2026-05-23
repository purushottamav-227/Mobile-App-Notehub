import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { uploadPDF, uploadProfilePicture } from '../middleware/upload';
import {
  uploadNotePDF,
  downloadPDF,
  viewPDF,
  uploadUserProfilePicture,
  getProfilePicture
} from '../controllers/fileController';

const router = Router();

// PDF routes
router.post('/pdf/upload', requireAuth, uploadPDF.single('pdf'), asyncHandler(uploadNotePDF));
router.get('/pdf/:noteId/download', asyncHandler(downloadPDF));
router.get('/pdf/:noteId/view', asyncHandler(viewPDF));

// Profile picture routes
router.post('/profile/:userId/upload', requireAuth, uploadProfilePicture.single('profilePicture'), asyncHandler(uploadUserProfilePicture));
router.get('/profile/:userId', asyncHandler(getProfilePicture));

export default router;
