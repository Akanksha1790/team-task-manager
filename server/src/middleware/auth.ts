import type { NextFunction, Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { AUTH_COOKIE_NAME, readAuthCookie } from "../lib/auth.js";
import { HttpError } from "../lib/http.js";

export async function requireAuth(request: Request, _response: Response, next: NextFunction) {
  const token = request.cookies?.[AUTH_COOKIE_NAME];
  const payload = readAuthCookie(token);

  if (!payload) {
    next(new HttpError(401, "Please log in to continue."));
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, email: true, name: true }
  });

  if (!user) {
    next(new HttpError(401, "This session is no longer valid."));
    return;
  }

  request.user = user;
  next();
}

