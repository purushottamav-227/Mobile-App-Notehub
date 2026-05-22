import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { env } from '../config/env';
import { isDatabaseReady } from '../config/db';
import { UserModel } from '../models/User';
import { createMemoryUser, findMemoryUserByEmail } from '../store/memoryStore';
import { sendError, sendSuccess } from '../utils/http';
import { signAuthToken } from '../utils/jwt';
import { loginSchema, registerSchema } from '../validators/auth';

export async function register(req: Request, res: Response) {
  const payload = registerSchema.parse(req.body);

  if (payload.role === 'admin' && payload.adminCode !== env.ADMIN_SECRET_CODE) {
    return sendError(res, 'Invalid admin secret code.', 403);
  }

  let user:
    | {
        _id?: string;
        id?: string;
        firstName: string;
        lastName: string;
        email: string;
        role: 'user' | 'admin';
      }
    | null = null;

  if (isDatabaseReady()) {
    const existingUser = await UserModel.findOne({ email: payload.email.toLowerCase() });
    if (existingUser) {
      return sendError(res, 'Email is already registered.', 409);
    }

    const passwordHash = await bcrypt.hash(payload.password, 12);
    user = await UserModel.create({
      firstName: payload.firstName,
      lastName: payload.lastName,
      email: payload.email.toLowerCase(),
      passwordHash,
      role: payload.role
    });
  } else {
    const existingUser = findMemoryUserByEmail(payload.email, payload.role);
    if (existingUser) {
      return sendError(res, 'Email is already registered.', 409);
    }
    user = await createMemoryUser({
      firstName: payload.firstName,
      lastName: payload.lastName,
      email: payload.email.toLowerCase(),
      password: payload.password,
      role: payload.role
    });
  }

  if (!user) {
    return sendError(res, 'Unable to create account.', 500);
  }

  const token = signAuthToken({
    userId: String(user._id ?? user.id),
    role: user.role
  });

  return sendSuccess(
    res,
    {
      token,
      user: {
        id: String(user._id ?? user.id),
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role
      }
    },
    201
  );
}

export async function login(req: Request, res: Response) {
  const payload = loginSchema.parse(req.body);
  const databaseMode = isDatabaseReady();
  const user = databaseMode
    ? await UserModel.findOne({ email: payload.email.toLowerCase(), role: payload.role })
    : findMemoryUserByEmail(payload.email, payload.role);

  if (!user) {
    return sendError(res, `No ${payload.role} account found for this email.`, 404);
  }

  const passwordMatches = await bcrypt.compare(payload.password, user.passwordHash);
  if (!passwordMatches) {
    return sendError(res, 'Incorrect password.', 401);
  }

  if (payload.role === 'admin' && payload.adminCode !== env.ADMIN_SECRET_CODE) {
    return sendError(res, 'Invalid admin secret code.', 403);
  }

  const token = signAuthToken({
    userId: String(user._id ?? user.id),
    role: user.role
  });

  return sendSuccess(res, {
    token,
    user: {
      id: String(user._id ?? user.id),
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role
    }
  });
}
