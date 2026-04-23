export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number = 500,
    public override readonly cause?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export class ValidationError extends AppError {
  constructor(message: string, cause?: unknown) {
    super("VALIDATION", message, 400, cause);
  }
}

export class AuthError extends AppError {
  constructor(message = "Unauthorized") {
    super("AUTH", message, 401);
  }
}

export class NotFoundError extends AppError {
  constructor(what: string) {
    super("NOT_FOUND", `${what} not found`, 404);
  }
}

export class UpstreamError extends AppError {
  constructor(service: string, cause?: unknown) {
    super("UPSTREAM", `Upstream service '${service}' failed`, 502, cause);
  }
}
