export interface ErrorDetails {
  statusCode?: number;
  responseData?: Record<string, unknown>;
  requestId?: string;
  /** Machine-readable error code from the API, e.g. "insufficient_credits". */
  code?: string;
}

/**
 * Base error class for ActorHub SDK errors.
 *
 * `code` carries the API's error code when it sends one. Codes from the
 * creation routes: invalid, insufficient_credits, licence_required,
 * commercial_off, video_closed, not_found, daily_limit, busy.
 */
export class ActorHubError extends Error {
  public readonly statusCode?: number;
  public readonly responseData: Record<string, unknown>;
  public readonly requestId?: string;
  public readonly code?: string;

  constructor(message: string, details?: ErrorDetails) {
    super(message);
    this.name = 'ActorHubError';
    this.statusCode = details?.statusCode;
    this.responseData = details?.responseData || {};
    this.requestId = details?.requestId;
    this.code = details?.code;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ActorHubError);
    }
  }

  toString(): string {
    const parts = [this.message];
    if (this.code) {
      parts.push(`[${this.code}]`);
    }
    if (this.statusCode) {
      parts.push(`(HTTP ${this.statusCode})`);
    }
    if (this.requestId) {
      parts.push(`[Request ID: ${this.requestId}]`);
    }
    return parts.join(' ');
  }
}

/**
 * Raised when API key is invalid or missing.
 */
export class AuthenticationError extends ActorHubError {
  constructor(message = 'Invalid or missing API key', details?: ErrorDetails) {
    super(message, { ...details, statusCode: 401 });
    this.name = 'AuthenticationError';
  }
}

/**
 * Raised on HTTP 402: the wallet or the credit balance is too low.
 */
export class PaymentRequiredError extends ActorHubError {
  constructor(message = 'Insufficient balance', details?: ErrorDetails) {
    super(message, { ...details, statusCode: 402 });
    this.name = 'PaymentRequiredError';
  }
}

/**
 * Raised on HTTP 403, e.g. no active licence for the person (licence_required)
 * or the person does not allow commercial use (commercial_off).
 */
export class PermissionDeniedError extends ActorHubError {
  constructor(message = 'Permission denied', details?: ErrorDetails) {
    super(message, { ...details, statusCode: 403 });
    this.name = 'PermissionDeniedError';
  }
}

/**
 * Raised on HTTP 409: the request is valid but cannot be done in the
 * account's present state. In test mode the code is `demo_mode` (the call
 * would have charged, issued or sent something real): expected, do not retry.
 */
export class ConflictError extends ActorHubError {
  constructor(message = 'Conflict', details?: ErrorDetails) {
    super(message, { ...details, statusCode: 409 });
    this.name = 'ConflictError';
  }
}

/**
 * Raised when rate limit is exceeded (also daily_limit and busy).
 */
export class RateLimitError extends ActorHubError {
  public readonly retryAfter?: number;

  constructor(
    message = 'Rate limit exceeded',
    retryAfter?: number,
    details?: ErrorDetails
  ) {
    super(message, { ...details, statusCode: 429 });
    this.name = 'RateLimitError';
    this.retryAfter = retryAfter;
  }
}

/**
 * Raised when request validation fails.
 */
export class ValidationError extends ActorHubError {
  public readonly errors: Record<string, unknown>;
  /** The same errors as `{field: message}`, whichever shape the API used. */
  public readonly fieldErrors: Record<string, string>;

  constructor(
    message = 'Validation error',
    errors?: Record<string, unknown>,
    details?: ErrorDetails
  ) {
    super(message, { statusCode: 422, ...details });
    this.name = 'ValidationError';
    this.errors = errors || {};
    this.fieldErrors = toFieldErrors(errors);
  }
}

/**
 * `{field: message}` from either shape the API sends: a mapping, or FastAPI's
 * list of `{loc: [...], msg}`. Body/query prefixes are dropped, so the key is
 * the field name the caller passed.
 */
export function toFieldErrors(errors: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (Array.isArray(errors)) {
    for (const item of errors) {
      if (!item || typeof item !== 'object') continue;
      const e = item as { loc?: unknown[]; msg?: unknown; message?: unknown };
      const loc = (e.loc || []).map(String).filter((p) => !['body', 'query', 'path'].includes(p));
      out[loc.join('.') || '_'] = String(e.msg ?? e.message ?? 'invalid');
    }
  } else if (errors && typeof errors === 'object') {
    for (const [key, value] of Object.entries(errors as Record<string, unknown>)) {
      out[key] = Array.isArray(value) ? value.map(String).join('; ') : String(value);
    }
  }
  return out;
}

/**
 * Raised when requested resource is not found.
 */
export class NotFoundError extends ActorHubError {
  constructor(message = 'Resource not found', details?: ErrorDetails) {
    super(message, { ...details, statusCode: 404 });
    this.name = 'NotFoundError';
  }
}

/**
 * Raised when server returns 5xx error. `retryAfter` (seconds) is set when a
 * 503 says how long to wait.
 */
export class ServerError extends ActorHubError {
  public readonly retryAfter?: number;

  constructor(message = 'Server error', details?: ErrorDetails, retryAfter?: number) {
    super(message, details);
    this.name = 'ServerError';
    this.retryAfter = retryAfter;
  }
}

/**
 * A 2xx answer whose body is not JSON (a proxy or gateway page, a cut-off
 * body). Raised instead of returning an empty object that would read as data.
 */
export class InvalidResponseError extends ActorHubError {
  constructor(message = 'The API answered with a body that is not JSON', details?: ErrorDetails) {
    super(message, { ...details, code: 'invalid_response' });
    this.name = 'InvalidResponseError';
  }
}

/**
 * Raised by waitForCreation when the job does not finish in time.
 */
export class CreationTimeoutError extends ActorHubError {
  public readonly jobId: string;

  constructor(jobId: string, timeoutMs: number) {
    super(`Creation ${jobId} did not finish within ${timeoutMs} ms`, { code: 'timeout' });
    this.name = 'CreationTimeoutError';
    this.jobId = jobId;
  }
}
