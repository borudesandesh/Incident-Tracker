import 'dotenv/config';

export function loadConfig() {
  const { PORT = 5000, MONGODB_URI, JWT_SECRET, CLIENT_ORIGIN = 'http://localhost:5173' } = process.env;
  // Fail at startup rather than on the first request.
  if (!MONGODB_URI || !JWT_SECRET) {
    throw new Error('MONGODB_URI and JWT_SECRET must be set (see .env.example)');
  }
  return { port: Number(PORT), mongoUri: MONGODB_URI, jwtSecret: JWT_SECRET, clientOrigin: CLIENT_ORIGIN };
}
