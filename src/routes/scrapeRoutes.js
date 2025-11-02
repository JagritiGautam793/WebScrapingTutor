import express from 'express';
import { jiraScraper } from '../services/jiraScraper.js';
import { logger } from '../utils/logger.js';

const router = express.Router();

/**
 * GET /api/scrape/status
 * Get scraping status for all projects
 */
router.get('/status', async (req, res) => {
  try {
    const status = jiraScraper.getAllStatus();
    res.json({
      success: true,
      data: status,
    });
  } catch (error) {
    logger.error('Error getting scrape status', { error: error.message });
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/scrape/status/:projectKey
 * Get scraping status for a specific project
 */
router.get('/status/:projectKey', async (req, res) => {
  try {
    const { projectKey } = req.params;
    const status = jiraScraper.getStatus(projectKey.toUpperCase());
    const checkpointStatus = await jiraScraper.getCheckpointStatus(projectKey.toUpperCase());
    
    res.json({
      success: true,
      data: {
        realtime: status,
        checkpoint: checkpointStatus,
      },
    });
  } catch (error) {
    logger.error('Error getting project status', { error: error.message });
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /api/scrape/start
 * Start scraping all configured projects
 */
router.post('/start', async (req, res) => {
  try {
    const { resume = true, batchSize = 50 } = req.body;
    
    // Start scraping in background
    jiraScraper.scrapeAll({ resume, batchSize }).catch(error => {
      logger.error('Background scraping error', { error: error.message });
    });
    
    res.json({
      success: true,
      message: 'Scraping started for all projects',
      projects: jiraScraper.projects,
    });
  } catch (error) {
    logger.error('Error starting scrape', { error: error.message });
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /api/scrape/start/:projectKey
 * Start scraping a specific project
 */
router.post('/start/:projectKey', async (req, res) => {
  try {
    const { projectKey } = req.params;
    const { resume = true, batchSize = 50 } = req.body;
    
    // Start scraping in background
    jiraScraper.scrapeProject(projectKey.toUpperCase(), { resume, batchSize }).catch(error => {
      logger.error('Background scraping error', {
        project: projectKey,
        error: error.message,
      });
    });
    
    res.json({
      success: true,
      message: `Scraping started for project ${projectKey}`,
      projectKey: projectKey.toUpperCase(),
    });
  } catch (error) {
    logger.error('Error starting project scrape', { error: error.message });
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/scrape/health
 * Health check endpoint
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

export default router;
