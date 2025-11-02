import dotenv from 'dotenv';

dotenv.config();

export const config = {
  jira: {
    baseUrl: process.env.JIRA_BASE_URL || 'https://issues.apache.org/jira',
    apiVersion: process.env.JIRA_API_VERSION || 'rest/api/2',
    projects: (process.env.JIRA_PROJECTS || 'KAFKA,SPARK,HADOOP').split(',').map(p => p.trim()),
  },
  
  rateLimit: {
    maxRequestsPerMinute: parseInt(process.env.MAX_REQUESTS_PER_MINUTE || '60'),
    requestDelayMs: parseInt(process.env.REQUEST_DELAY_MS || '1000'),
  },
  
  server: {
    port: parseInt(process.env.PORT || '3000'),
    nodeEnv: process.env.NODE_ENV || 'development',
  },
  
  storage: {
    dataDir: process.env.DATA_DIR || './data',
    checkpointDir: process.env.CHECKPOINT_DIR || './checkpoints',
    outputDir: process.env.OUTPUT_DIR || './output',
  },
  
  retry: {
    maxRetries: parseInt(process.env.MAX_RETRIES || '5'),
    retryDelayMs: parseInt(process.env.RETRY_DELAY_MS || '2000'),
    backoffMultiplier: parseFloat(process.env.BACKOFF_MULTIPLIER || '2'),
  },
  
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
};
