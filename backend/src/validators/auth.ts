import { z } from 'zod';

export const registerSchema = z.object({
  firstName: z.string().trim().min(1),
  lastName: z.string().trim().min(1),
  email: z.string().trim().email(),
  password: z.string().min(8),
  role: z.enum(['user', 'admin']),
  adminCode: z.string().optional()
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8),
  role: z.enum(['user', 'admin']),
  adminCode: z.string().optional()
});
