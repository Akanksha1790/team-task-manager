import type { NextFunction, Request, Response } from "express";

export class HttpError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export const asyncHandler =
  (
    callback: (request: Request, response: Response, next: NextFunction) => Promise<void>
  ) =>
  (request: Request, response: Response, next: NextFunction) => {
    callback(request, response, next).catch(next);
  };

