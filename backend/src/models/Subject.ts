import mongoose, { Schema } from 'mongoose';

export interface SubjectDocument {
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

const subjectSchema = new Schema<SubjectDocument>(
  {
    name: { type: String, required: true, unique: true, trim: true }
  },
  {
    timestamps: true
  }
);

export const SubjectModel = mongoose.models.Subject || mongoose.model<SubjectDocument>('Subject', subjectSchema);
