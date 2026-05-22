import mongoose from 'mongoose';
import type { Request, Response } from 'express';
import { isDatabaseReady } from '../config/db';
import { NoteModel } from '../models/Note';
import { SubjectModel } from '../models/Subject';
import { UserModel } from '../models/User';
import {
  createMemoryNote,
  createMemorySubject,
  deleteMemoryUser,
  deleteMemorySubject,
  incrementMemoryDownload,
  incrementMemoryLike,
  listApprovedMemoryNotes,
  listMemoryNotes,
  listMemorySubjects,
  listMemoryNotesByAuthor,
  listMemoryUsers,
  updateMemorySubject,
  updateMemoryNoteStatus
} from '../store/memoryStore';
import { sendError, sendSuccess } from '../utils/http';
import { createNoteSchema, noteStatusSchema } from '../validators/note';
import { createSubjectSchema, updateSubjectSchema } from '../validators/subject';

const defaultSubjects = ['Computer Science', 'Mathematics', 'Chemistry', 'Physics', 'Biology', 'History', 'Literature', 'Economics'];

async function ensureDatabaseSubjects() {
  const count = await SubjectModel.countDocuments();
  if (count === 0) {
    await SubjectModel.insertMany(defaultSubjects.map(name => ({ name })));
  }
}

export async function listApprovedNotes(_req: Request, res: Response) {
  if (!isDatabaseReady()) {
    const notes = listApprovedMemoryNotes().map(note => ({
      ...note,
      _id: note.id,
      authorId: {
        _id: note.authorId,
        firstName: note.authorName.split(' ')[0] ?? 'NoteHub',
        lastName: note.authorName.split(' ').slice(1).join(' ')
      }
    }));
    return sendSuccess(res, notes);
  }

  const notes = await NoteModel.find({ status: 'approved' })
    .sort({ createdAt: -1 })
    .populate('authorId', 'firstName lastName email role');

  return sendSuccess(res, notes);
}

export async function listSubjects(_req: Request, res: Response) {
  if (!isDatabaseReady()) {
    return sendSuccess(res, listMemorySubjects());
  }

  await ensureDatabaseSubjects();
  const subjects = await SubjectModel.find({}, { _id: 0, name: 1 }).sort({ name: 1 });
  return sendSuccess(res, subjects.map(subject => subject.name));
}

export async function createNote(req: Request, res: Response) {
  const payload = createNoteSchema.parse(req.body);

  if (!isDatabaseReady()) {
    const user = listMemoryUsers().find(item => item.id === req.auth!.userId);
    const note = createMemoryNote({
      ...payload,
      authorId: req.auth!.userId,
      authorName: user ? `${user.firstName} ${user.lastName}`.trim() : 'NoteHub User',
      status: req.auth?.role === 'admin' ? 'approved' : 'pending'
    });
    return sendSuccess(
      res,
      {
        ...note,
        _id: note.id,
        authorId: {
          _id: note.authorId,
          firstName: user?.firstName ?? 'NoteHub',
          lastName: user?.lastName ?? 'User'
        }
      },
      201
    );
  }

  const note = await NoteModel.create({
    ...payload,
    authorId: new mongoose.Types.ObjectId(req.auth!.userId),
    status: req.auth?.role === 'admin' ? 'approved' : 'pending'
  });

  return sendSuccess(res, note, 201);
}

export async function listMyNotes(req: Request, res: Response) {
  if (!isDatabaseReady()) {
    const items = listMemoryNotesByAuthor(req.auth!.userId).map(note => ({
      ...note,
      _id: note.id,
      authorId: {
        _id: note.authorId,
        firstName: note.authorName.split(' ')[0] ?? 'NoteHub',
        lastName: note.authorName.split(' ').slice(1).join(' ')
      }
    }));
    return sendSuccess(res, items);
  }

  const notes = await NoteModel.find({ authorId: req.auth!.userId }).sort({ createdAt: -1 });
  return sendSuccess(res, notes);
}

export async function incrementDownload(req: Request, res: Response) {
  const noteId = String(req.params.id);
  if (!isDatabaseReady()) {
    const note = incrementMemoryDownload(noteId);
    return sendSuccess(res, note ? { ...note, _id: note.id } : null);
  }

  const note = await NoteModel.findByIdAndUpdate(
    noteId,
    { $inc: { downloads: 1 } },
    { new: true }
  );
  return sendSuccess(res, note);
}

export async function incrementLike(req: Request, res: Response) {
  const noteId = String(req.params.id);
  if (!isDatabaseReady()) {
    const note = incrementMemoryLike(noteId);
    return sendSuccess(res, note ? { ...note, _id: note.id } : null);
  }

  const note = await NoteModel.findByIdAndUpdate(
    noteId,
    { $inc: { likes: 1 } },
    { new: true }
  );
  return sendSuccess(res, note);
}

export async function listAdminNotes(req: Request, res: Response) {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const typedStatus =
    status === 'pending' || status === 'approved' || status === 'rejected'
      ? status
      : undefined;
  if (!isDatabaseReady()) {
    const notes = listMemoryNotes(typedStatus).map(note => ({
      ...note,
      _id: note.id,
      authorId: {
        _id: note.authorId,
        firstName: note.authorName.split(' ')[0] ?? 'NoteHub',
        lastName: note.authorName.split(' ').slice(1).join(' ')
      }
    }));
    return sendSuccess(res, notes);
  }

  const filter = typedStatus ? { status: typedStatus } : {};
  const notes = await NoteModel.find(filter).sort({ createdAt: -1 }).populate('authorId', 'firstName lastName email');
  return sendSuccess(res, notes);
}

export async function updateNoteStatus(req: Request, res: Response) {
  const noteId = String(req.params.id);
  const payload = noteStatusSchema.parse(req.body);
  if (!isDatabaseReady()) {
    const note = updateMemoryNoteStatus(noteId, payload.status);
    return sendSuccess(res, note ? { ...note, _id: note.id } : null);
  }
  const note = await NoteModel.findByIdAndUpdate(noteId, { status: payload.status }, { new: true });
  return sendSuccess(res, note);
}

export async function listUsers(_req: Request, res: Response) {
  if (!isDatabaseReady()) {
    return sendSuccess(
      res,
      listMemoryUsers().map(user => ({
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role
      }))
    );
  }

  const users = await UserModel.find({}, { passwordHash: 0 }).sort({ createdAt: -1 });
  return sendSuccess(res, users);
}

export async function createSubject(req: Request, res: Response) {
  const payload = createSubjectSchema.parse(req.body);

  if (!isDatabaseReady()) {
    const subject = createMemorySubject(payload.name);
    return sendSuccess(res, subject, 201);
  }

  const existing = await SubjectModel.findOne({ name: payload.name });
  if (existing) {
    return sendError(res, 'Subject already exists.', 409);
  }

  const subject = await SubjectModel.create({ name: payload.name });
  return sendSuccess(res, subject.name, 201);
}

export async function renameSubject(req: Request, res: Response) {
  const currentName = String(req.params.name);
  const payload = updateSubjectSchema.parse(req.body);

  if (!isDatabaseReady()) {
    const updated = updateMemorySubject(currentName, payload.name);
    if (!updated) {
      return sendError(res, 'Subject not found.', 404);
    }
    return sendSuccess(res, updated);
  }

  const subject = await SubjectModel.findOneAndUpdate({ name: currentName }, { name: payload.name }, { new: true });
  if (!subject) {
    return sendError(res, 'Subject not found.', 404);
  }
  await NoteModel.updateMany({ subject: currentName }, { subject: payload.name });
  return sendSuccess(res, subject.name);
}

export async function removeSubject(req: Request, res: Response) {
  const subjectName = String(req.params.name);

  if (!isDatabaseReady()) {
    const deleted = deleteMemorySubject(subjectName);
    if (!deleted) {
      return sendError(res, 'Subject not found.', 404);
    }
    return sendSuccess(res, { name: subjectName });
  }

  const subject = await SubjectModel.findOneAndDelete({ name: subjectName });
  if (!subject) {
    return sendError(res, 'Subject not found.', 404);
  }
  return sendSuccess(res, { name: subjectName });
}

export async function deleteUser(req: Request, res: Response) {
  const userId = String(req.params.id);
  if (!isDatabaseReady()) {
    const user = listMemoryUsers().find(item => item.id === userId);
    if (!user) {
      return sendError(res, 'User not found.', 404);
    }
    if (user.role === 'admin') {
      return sendError(res, 'Admin accounts cannot be deleted from this action.', 403);
    }
    deleteMemoryUser(userId);
    return sendSuccess(res, { id: userId });
  }

  const user = await UserModel.findById(userId);
  if (!user) {
    return sendError(res, 'User not found.', 404);
  }
  if (user.role === 'admin') {
    return sendError(res, 'Admin accounts cannot be deleted from this action.', 403);
  }

  await UserModel.findByIdAndDelete(userId);
  await NoteModel.deleteMany({ authorId: user._id });
  return sendSuccess(res, { id: userId });
}
