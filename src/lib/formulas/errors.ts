/**
 * Error types the service layer throws. API routes and server actions map
 * them to HTTP status codes or user-facing messages.
 */

/** The signed-in user is not allowed to perform the action (HTTP 403). */
export class ForbiddenError extends Error {
  constructor(message = 'You are not allowed to do this') {
    super(message);
    this.name = 'ForbiddenError';
  }
}

/**
 * The formula does not exist, or the user may not see it. The two cases are
 * deliberately indistinguishable so private formulas cannot be probed (HTTP 404).
 */
export class NotFoundError extends Error {
  constructor(message = 'Formula not found') {
    super(message);
    this.name = 'NotFoundError';
  }
}
