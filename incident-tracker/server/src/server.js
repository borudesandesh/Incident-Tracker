import { createApp } from './app.js';
import { connectDb } from './config/db.js';
import { loadConfig } from './config/env.js';

const config = loadConfig();
await connectDb(config.mongoUri);
createApp(config).listen(config.port, () => console.log(`API listening on http://localhost:${config.port}`));
