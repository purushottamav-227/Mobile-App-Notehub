import fs from 'fs';
import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { isDatabaseReady } from '../config/db';
import { NoteModel } from '../models/Note';
import { UserModel } from '../models/User';
import { sendError, sendSuccess } from '../utils/http';

// Upload PDF for a note
export async function uploadNotePDF(req: Request, res: Response) {
  if (!isDatabaseReady()) {
    return sendError(res, 'Database not available', 503);
  }

  if (!req.file) {
    return sendError(res, 'No file uploaded', 400);
  }

  if (!req.auth) {
    return sendError(res, 'Unauthorized', 401);
  }

  const { title, subject, description, pages } = req.body;

  if (!title || !subject || !pages) {
    fs.unlink(req.file.path, () => {});
    return sendError(res, 'Missing required fields: title, subject, pages', 400);
  }

  try {
    const note = await NoteModel.create({
      title: String(title),
      subject: String(subject),
      description: typeof description === 'string' ? description : undefined,
      pages: Number.parseInt(String(pages), 10),
      fileName: req.file.originalname,
      pdfPath: req.file.path,
      authorId: new mongoose.Types.ObjectId(req.auth.userId),
      status: req.auth.role === 'admin' ? 'approved' : 'pending'
    });

    const finalNote = await NoteModel.findByIdAndUpdate(
      note._id,
      { fileUrl: `/api/files/pdf/${note._id}/view` },
      { new: true }
    );

    return sendSuccess(res, finalNote, 201);
  } catch {
    fs.unlink(req.file.path, () => {});
    return sendError(res, 'Failed to create note', 500);
  }
}

// Download PDF
export async function downloadPDF(req: Request, res: Response) {
  const { noteId } = req.params;

  if (!isDatabaseReady()) {
    return sendError(res, 'Database not available', 503);
  }

  try {
    const note = await NoteModel.findById(noteId);

    if (!note || !note.pdfPath) {
      return sendError(res, 'PDF not found', 404);
    }

    await NoteModel.findByIdAndUpdate(noteId, { $inc: { downloads: 1 } });

    if (!fs.existsSync(note.pdfPath)) {
      return sendError(res, 'PDF file not found on server', 404);
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${note.fileName}"`);
    res.setHeader('Content-Length', fs.statSync(note.pdfPath).size);

    const fileStream = fs.createReadStream(note.pdfPath);
    fileStream.pipe(res);

    fileStream.on('error', () => {
      return sendError(res, 'Error reading file', 500);
    });
  } catch {
    return sendError(res, 'Failed to download PDF', 500);
  }
}

// View PDF (stream for viewing)
export async function viewPDF(req: Request, res: Response) {
  const { noteId } = req.params;

  if (!isDatabaseReady()) {
    return sendError(res, 'Database not available', 503);
  }

  try {
    const note = await NoteModel.findById(noteId);

    if (!note || !note.pdfPath) {
      return sendError(res, 'PDF not found', 404);
    }

    if (!fs.existsSync(note.pdfPath)) {
      return sendError(res, 'PDF file not found on server', 404);
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${note.fileName}"`);
    res.setHeader('Content-Length', fs.statSync(note.pdfPath).size);

    const fileStream = fs.createReadStream(note.pdfPath);
    fileStream.pipe(res);

    fileStream.on('error', () => {
      return sendError(res, 'Error reading file', 500);
    });
  } catch {
    return sendError(res, 'Failed to view PDF', 500);
  }
}

// Upload profile picture
export async function uploadUserProfilePicture(req: Request, res: Response) {
  if (!isDatabaseReady()) {
    return sendError(res, 'Database not available', 503);
  }

  if (!req.file) {
    return sendError(res, 'No file uploaded', 400);
  }

  if (!req.auth) {
    return sendError(res, 'Unauthorized', 401);
  }

  const { userId } = req.params;

  if (req.auth.userId !== userId && req.auth.role !== 'admin') {
    fs.unlink(req.file.path, () => {});
    return sendError(res, 'Unauthorized to update this profile', 403);
  }

  try {
    const user = await UserModel.findById(userId);
    if (user?.profilePicture && fs.existsSync(user.profilePicture)) {
      fs.unlink(user.profilePicture, () => {});
    }

    const updatedUser = await UserModel.findByIdAndUpdate(
      userId,
      { profilePicture: req.file.path },
      { new: true }
    );

    return sendSuccess(res, {
      id: updatedUser?._id,
      firstName: updatedUser?.firstName,
      lastName: updatedUser?.lastName,
      email: updatedUser?.email,
      role: updatedUser?.role,
      profilePicture: req.file.path,
      profilePictureUrl: `/api/files/profile/${userId}`
    });
  } catch {
    fs.unlink(req.file.path, () => {});
    return sendError(res, 'Failed to upload profile picture', 500);
  }
}

// Get profile picture
export async function getProfilePicture(req: Request, res: Response) {
  const { userId } = req.params;

  if (!isDatabaseReady()) {
    return sendError(res, 'Database not available', 503);
  }

  try {
    const user = await UserModel.findById(userId);

    if (!user || !user.profilePicture) {
      return sendError(res, 'Profile picture not found', 404);
    }

    if (!fs.existsSync(user.profilePicture)) {
      return sendError(res, 'Profile picture file not found on server', 404);
    }

    res.setHeader('Content-Type', 'image/*');
    const fileStream = fs.createReadStream(user.profilePicture);
    fileStream.pipe(res);

    fileStream.on('error', () => {
      return sendError(res, 'Error reading file', 500);
    });
  } catch {
    return sendError(res, 'Failed to get profile picture', 500);
  }
}
