import morgan from 'morgan';
import { Request, Response } from 'express';

// Custom token for request body (useful for debugging)
morgan.token('body', (req: Request) => {
  if (req.body && Object.keys(req.body).length > 0) {
    return JSON.stringify(req.body);
  }
  return '-';
});

// Development format with more details
const devFormat = ':method :url :status :response-time ms - :res[content-length]';

// Production format - combined with additional info
const prodFormat = ':remote-addr - :remote-user [:date[clf]] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent"';

// Create morgan middleware based on environment
export const requestLogger = morgan(
  process.env.NODE_ENV === 'production' ? prodFormat : devFormat,
  {
    skip: (req: Request, _res: Response) => {
      // Skip logging for health check endpoints to reduce noise
      return req.url.includes('/health');
    },
  }
);

export default requestLogger;
