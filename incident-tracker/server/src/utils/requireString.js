import { HttpError } from './HttpError.js';

// Rejects non-strings, so a body like {"email": {"$ne": null}} never reaches a query.
export function requireString(value, field) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new HttpError(400, `${field} is required`);
  }
  return value.trim();
}
