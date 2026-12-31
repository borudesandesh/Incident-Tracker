import jwt from 'jsonwebtoken';
import { HttpError } from '../utils/HttpError.js';

export function requireAuth(jwtSecret) {
  return (req, _res, next) => {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) return next(new HttpError(401, 'Please log in'));
    try {
      const payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
      req.userId = payload.sub;
      next();
    } catch {
      next(new HttpError(401, 'Session expired, please log in again'));
    }
  };
}
