import jwt from "jsonwebtoken";
import type { Response } from "express";
import { IS_PRODUCTION, JWT_SECRET } from "../config.js";

const COOKIE_NAME = "team_task_token";
const SEVEN_DAYS = 1000 * 60 * 60 * 24 * 7;

type TokenPayload = {
  userId: string;
};

export function signToken(userId: string) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string) {
  return jwt.verify(token, JWT_SECRET) as TokenPayload;
}

export function setAuthCookie(response: Response, userId: string) {
  response.cookie(COOKIE_NAME, signToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PRODUCTION,
    maxAge: SEVEN_DAYS
  });
}

export function clearAuthCookie(response: Response) {
  response.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PRODUCTION
  });
}

export function readAuthCookie(cookieValue?: string) {
  if (!cookieValue) {
    return null;
  }

  try {
    return verifyToken(cookieValue);
  } catch {
    return null;
  }
}

export const AUTH_COOKIE_NAME = COOKIE_NAME;

