import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { HttpError } from '../utils/HttpError.js';
import { requireString } from '../utils/requireString.js';

export function authController(jwtSecret) {
  const session = (user) => ({
    token: jwt.sign({ sub: user.id }, jwtSecret, { expiresIn: '8h' }),
    user: { id: user.id, name: user.name, email: user.email },
  });

  return {
    async register(req, res) {
      const name = requireString(req.body?.name, 'Name');
      const email = requireString(req.body?.email, 'Email');
      const password = requireString(req.body?.password, 'Password') && req.body.password;
      // bcrypt ignores everything after 72 bytes, so longer input is rejected.
      if (password.length < 8 || Buffer.byteLength(password) > 72) {
        throw new HttpError(400, 'Password must be 8 to 72 characters');
      }
      const passwordHash = await bcrypt.hash(password, 10);
      const user = await User.create({ name, email, passwordHash });
      res.status(201).json(session(user));
    },

    async login(req, res) {
      const email = requireString(req.body?.email, 'Email').toLowerCase();
      requireString(req.body?.password, 'Password');
      const user = await User.findOne({ email }).select('+passwordHash');
      const valid = user && (await bcrypt.compare(req.body.password, user.passwordHash));
      // Same message for both cases, so it does not reveal which emails exist.
      if (!valid) throw new HttpError(401, 'Wrong email or password');
      res.json(session(user));
    },
  };
}
