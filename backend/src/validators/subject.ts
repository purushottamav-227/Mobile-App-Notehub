import { z } from 'zod';

export const createSubjectSchema = z.object({
  name: z.string().trim().min(1)
});

export const updateSubjectSchema = z.object({
  name: z.string().trim().min(1)
});
