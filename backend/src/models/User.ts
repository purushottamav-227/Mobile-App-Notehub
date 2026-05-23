import mongoose, { Schema } from 'mongoose';
import { roles, type Role } from '../utils/constants';

export interface UserDocument {
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  role: Role;
  profilePicture?: string;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDocument>(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: roles, required: true },
    profilePicture: { type: String, trim: true }
  },
  {
    timestamps: true
  }
);

export const UserModel = mongoose.models.User || mongoose.model<UserDocument>('User', userSchema);
