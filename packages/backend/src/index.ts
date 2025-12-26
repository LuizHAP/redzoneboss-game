import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { APP_NAME, APP_VERSION } from '@endzone/shared';
import { healthRouter } from './routes/health';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/health', healthRouter);

// Root endpoint
app.get('/api', (_req, res) => {
  res.json({
    name: APP_NAME,
    version: APP_VERSION,
    status: 'running',
    timestamp: new Date().toISOString(),
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🏈 ${APP_NAME} Backend v${APP_VERSION}`);
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

export default app;
