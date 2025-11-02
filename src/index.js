import express from 'express';
import { config } from './config/config.js';
import { logger } from './utils/logger.js';
import { jiraScraper } from './services/jiraScraper.js';
import scrapeRoutes from './routes/scrapeRoutes.js';
import { ensureDir } from './utils/helpers.js';

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    query: req.query,
    ip: req.ip,
  });
  next();
});

// Routes
app.use('/api/scrape', scrapeRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Jira Scraper for LLM Training',
    version: '1.0.0',
    endpoints: {
      health: 'GET /api/scrape/health',
      status: 'GET /api/scrape/status',
      projectStatus: 'GET /api/scrape/status/:projectKey',
      startAll: 'POST /api/scrape/start',
      startProject: 'POST /api/scrape/start/:projectKey',
    },
    projects: config.jira.projects,
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
  });
});

// Error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
  });
  
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: err.message,
  });
});

// Initialize and start server
async function startServer() {
  try {
    // Create necessary directories
    await ensureDir(config.storage.dataDir);
    await ensureDir(config.storage.checkpointDir);
    await ensureDir(config.storage.outputDir);
    await ensureDir('logs');
    
    // Initialize scraper
    await jiraScraper.init();
    
    // Start server
    app.listen(config.server.port, () => {
      logger.info(`Server running on port ${config.server.port}`, {
        environment: config.server.nodeEnv,
        projects: config.jira.projects,
      });
      
      console.log('\n==============================================');
      console.log('🚀 Jira Scraper for LLM Training');
      console.log('==============================================');
      console.log(`📡 Server: http://localhost:${config.server.port}`);
      console.log(`📊 Projects: ${config.jira.projects.join(', ')}`);
      console.log('==============================================\n');
      console.log('Available Endpoints:');
      console.log(`  GET  /api/scrape/health`);
      console.log(`  GET  /api/scrape/status`);
      console.log(`  GET  /api/scrape/status/:projectKey`);
      console.log(`  POST /api/scrape/start`);
      console.log(`  POST /api/scrape/start/:projectKey`);
      console.log('==============================================\n');
    });
  } catch (error) {
    logger.error('Failed to start server', {
      error: error.message,
      stack: error.stack,
    });
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  logger.info('Received SIGINT, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('Received SIGTERM, shutting down gracefully...');
  process.exit(0);
});

// Start the server
startServer();
