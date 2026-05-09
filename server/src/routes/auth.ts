import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { asyncHandler, HttpError } from "../lib/http.js";
import { clearAuthCookie, setAuthCookie } from "../lib/auth.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const signupSchema = z.object({
  name: z.string().trim().min(2, "Name should be at least 2 characters."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(6, "Password should be at least 6 characters.")
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(6, "Password should be at least 6 characters.")
});

router.post(
  "/signup",
  asyncHandler(async (request, response) => {
    const values = signupSchema.parse(request.body);
    const existingUser = await prisma.user.findUnique({
      where: { email: values.email.toLowerCase() }
    });

    if (existingUser) {
      throw new HttpError(409, "An account with this email already exists.");
    }

    const passwordHash = await bcrypt.hash(values.password, 10);
    const user = await prisma.user.create({
      data: {
        name: values.name,
        email: values.email.toLowerCase(),
        passwordHash
      },
      select: { id: true, name: true, email: true }
    });

    setAuthCookie(response, user.id);
    response.status(201).json({ user });
  })
);

router.post(
  "/login",
  asyncHandler(async (request, response) => {
    const values = loginSchema.parse(request.body);
    const user = await prisma.user.findUnique({
      where: { email: values.email.toLowerCase() }
    });

    if (!user) {
      throw new HttpError(401, "Incorrect email or password.");
    }

    const isValidPassword = await bcrypt.compare(values.password, user.passwordHash);

    if (!isValidPassword) {
      throw new HttpError(401, "Incorrect email or password.");
    }

    setAuthCookie(response, user.id);
    response.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });
  })
);

router.post(
  "/logout",
  asyncHandler(async (_request, response) => {
    clearAuthCookie(response);
    response.status(204).send();
  })
);

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (request, response) => {
    response.json({ user: request.user });
  })
);

export default router;

