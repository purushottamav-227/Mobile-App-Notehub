import mongoose, { Schema } from 'mongoose';
import { noteStatuses, type NoteStatus } from '../utils/constants';

export interface NoteDocument {
  title: string;
  subject: string;
  description?: string;
  pages: number;
  fileName: string;
  fileUrl?: string;
  pdfPath?: string;
  status: NoteStatus;
  authorId: mongoose.Types.ObjectId;
  likes: number;
  downloads: number;
  createdAt: Date;
  updatedAt: Date;
}

const noteSchema = new Schema<NoteDocument>(
  {
    title: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    pages: { type: Number, required: true, min: 1 },
    fileName: { type: String, required: true, trim: true },
    fileUrl: { type: String, trim: true },
    pdfPath: { type: String, trim: true },
    status: { type: String, enum: noteStatuses, default: 'pending', required: true },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    likes: { type: Number, default: 0, min: 0 },
    downloads: { type: Number, default: 0, min: 0 }
  },
  {
    timestamps: true
  }
);

noteSchema.index({ status: 1, createdAt: -1 });
noteSchema.index({ subject: 1, status: 1 });

export const NoteModel = mongoose.models.Note || mongoose.model<NoteDocument>('Note', noteSchema);
