import dotenv from 'dotenv';

dotenv.config();

export const config = {
  // GitHub Configuration
  githubToken: process.env.GITHUB_TOKEN,
  repositories: (process.env.GITHUB_REPOSITORIES || '')
    .split(',')
    .map(r => r.trim())
    .filter(r => r),

  // askCopilot Configuration
  askCopilotHost: process.env.ASK_COPILOT_HOST || 'localhost',
  askCopilotPort: parseInt(process.env.ASK_COPILOT_PORT || '49152', 10),

  // Polling Configuration
  pollInterval: parseInt(process.env.POLL_INTERVAL || '30000', 10),
  maxRetries: parseInt(process.env.MAX_RETRIES || '3', 10),
  retryDelay: parseInt(process.env.RETRY_DELAY || '1000', 10),

  // Logging
  logLevel: process.env.LOG_LEVEL || 'info',
};
