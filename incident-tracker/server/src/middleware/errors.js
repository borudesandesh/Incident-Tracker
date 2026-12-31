import { HttpError } from '../utils/HttpError.js';

export function notFound(_req, _res, next) {
  next(new HttpError(404, 'Route not found'));
}

// Single place where every error becomes a JSON response.
export function errorHandler(err, _req, res, _next) {
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((e) => e.message).join(', ');
    return res.status(400).json({ error: message });
  }
  if (err.name === 'CastError') return res.status(400).json({ error: `Invalid ${err.path}` });
  if (err.code === 11000) return res.status(409).json({ error: 'That email is already registered' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' });

  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong' : err.message });
}
