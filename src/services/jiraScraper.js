import { jiraClient } from './jiraClient.js';
import { CheckpointManager } from './checkpointManager.js';
import { dataTransformer } from './dataTransformer.js';
import { logger } from '../utils/logger.js';
import { config } from '../config/config.js';

/**
 * Main scraper orchestrator
 */
export class JiraScraper {
  constructor() {
    this.projects = config.jira.projects;
    this.activeScrapers = new Map();
  }
  
  /**
   * Initialize scraper
   */
  async init() {
    await dataTransformer.init();
    logger.info('Jira Scraper initialized', {
      projects: this.projects,
    });
  }
  
  /**
   * Scrape a single project
   */
  async scrapeProject(projectKey, options = {}) {
    const { resume = true, batchSize = 50 } = options;
    
    logger.info(`Starting scrape for project: ${projectKey}`);
    
    const checkpointManager = new CheckpointManager(projectKey);
    await checkpointManager.init();
    
    let checkpoint = await checkpointManager.load();
    
    // Check if we should resume or start fresh
    if (!resume || checkpoint.status === 'completed') {
      logger.info(`Starting fresh scrape for ${projectKey}`);
      await checkpointManager.reset();
      checkpoint = await checkpointManager.load();
    }
    
    await checkpointManager.markInProgress();
    
    try {
      // Track scraping progress
      const stats = {
        projectKey,
        startTime: Date.now(),
        processedCount: checkpoint.processedCount || 0,
        errorCount: 0,
        totalIssues: 0,
      };
      
      // Store active scraper
      this.activeScrapers.set(projectKey, {
        status: 'running',
        stats,
        startedAt: new Date().toISOString(),
      });
      
      // Iterate through all issues
      for await (const batch of jiraClient.getAllIssuesForProject(projectKey, batchSize)) {
        logger.info(`Processing batch for ${projectKey}`, {
          fetched: batch.fetched,
          total: batch.total,
          progress: `${batch.startAt + batch.fetched}/${batch.total}`,
        });
        
        stats.totalIssues = batch.total;
        
        // Transform and save batch
        const result = await dataTransformer.transformAndSaveBatch(
          projectKey,
          batch.issues
        );
        
        stats.processedCount += result.successCount;
        stats.errorCount += result.errorCount;
        
        // Update checkpoint after each batch
        const lastIssue = batch.issues[batch.issues.length - 1];
        await checkpointManager.update({
          lastIssueKey: lastIssue.key,
          lastIssueId: lastIssue.id,
          processedCount: stats.processedCount,
          totalCount: batch.total,
          status: 'in-progress',
        });
        
        // Update active scraper stats
        this.activeScrapers.set(projectKey, {
          status: 'running',
          stats,
          startedAt: this.activeScrapers.get(projectKey).startedAt,
          lastUpdate: new Date().toISOString(),
        });
        
        logger.info(`Batch processed for ${projectKey}`, {
          processed: stats.processedCount,
          total: batch.total,
          errors: stats.errorCount,
        });
      }
      
      // Mark as complete
      await checkpointManager.markComplete();
      
      const duration = Date.now() - stats.startTime;
      const durationMinutes = Math.round(duration / 60000);
      
      logger.info(`Scraping completed for ${projectKey}`, {
        processed: stats.processedCount,
        errors: stats.errorCount,
        duration: `${durationMinutes} minutes`,
      });
      
      // Update final status
      this.activeScrapers.set(projectKey, {
        status: 'completed',
        stats,
        startedAt: this.activeScrapers.get(projectKey).startedAt,
        completedAt: new Date().toISOString(),
        duration: durationMinutes,
      });
      
      return stats;
    } catch (error) {
      logger.error(`Scraping failed for ${projectKey}`, {
        error: error.message,
        stack: error.stack,
      });
      
      await checkpointManager.markFailed(error);
      
      // Update error status
      this.activeScrapers.set(projectKey, {
        status: 'failed',
        error: error.message,
        startedAt: this.activeScrapers.get(projectKey)?.startedAt,
        failedAt: new Date().toISOString(),
      });
      
      throw error;
    }
  }
  
  /**
   * Scrape all configured projects
   */
  async scrapeAll(options = {}) {
    logger.info('Starting scrape for all projects', {
      projects: this.projects,
    });
    
    const results = [];
    
    for (const projectKey of this.projects) {
      try {
        const result = await this.scrapeProject(projectKey, options);
        results.push({
          projectKey,
          success: true,
          ...result,
        });
      } catch (error) {
        results.push({
          projectKey,
          success: false,
          error: error.message,
        });
      }
    }
    
    logger.info('All projects scraped', {
      total: results.length,
      successful: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
    });
    
    return results;
  }
  
  /**
   * Get scraping status for a project
   */
  getStatus(projectKey) {
    return this.activeScrapers.get(projectKey) || { status: 'not-started' };
  }
  
  /**
   * Get status for all projects
   */
  getAllStatus() {
    const statuses = {};
    for (const [projectKey, status] of this.activeScrapers) {
      statuses[projectKey] = status;
    }
    return statuses;
  }
  
  /**
   * Get checkpoint status for a project
   */
  async getCheckpointStatus(projectKey) {
    const checkpointManager = new CheckpointManager(projectKey);
    await checkpointManager.init();
    return await checkpointManager.getStatus();
  }
}

export const jiraScraper = new JiraScraper();
