import { z } from 'zod';

export const createNoteSchema = z.object({
  title: z.string().trim().min(1),
  subject: z.string().trim().min(1),
  description: z.string().trim().optional(),
  pages: z.number().int().min(1),
  fileName: z.string().trim().min(1),
  fileUrl: z.string().trim().url().optional()
});

export const noteStatusSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected'])
});
