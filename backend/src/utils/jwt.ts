import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import type { Role } from './constants';

export type AuthTokenPayload = {
  userId: string;
  role: Role;
};

export function signAuthToken(payload: AuthTokenPayload) {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn']
  });
}

export function verifyAuthToken(token: string) {
  return jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
}
