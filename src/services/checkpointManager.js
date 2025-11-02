import path from 'path';
import { config } from '../config/config.js';
import { logger } from '../utils/logger.js';
import { readJSON, writeJSON, ensureDir } from '../utils/helpers.js';

/**
 * Checkpoint manager for resumable scraping
 */
export class CheckpointManager {
  constructor(projectKey) {
    this.projectKey = projectKey;
    this.checkpointFile = path.join(
      config.storage.checkpointDir,
      `${projectKey.toLowerCase()}_checkpoint.json`
    );
  }
  
  /**
   * Initialize checkpoint directory
   */
  async init() {
    await ensureDir(config.storage.checkpointDir);
  }
  
  /**
   * Load checkpoint data
   */
  async load() {
    try {
      const checkpoint = await readJSON(this.checkpointFile);
      
      if (checkpoint) {
        logger.info(`Loaded checkpoint for ${this.projectKey}`, {
          lastIssueKey: checkpoint.lastIssueKey,
          processedCount: checkpoint.processedCount,
        });
        return checkpoint;
      }
    } catch (error) {
      logger.warn(`No checkpoint found for ${this.projectKey}, starting fresh`);
    }
    
    return {
      projectKey: this.projectKey,
      lastIssueKey: null,
      lastIssueId: null,
      processedCount: 0,
      totalCount: 0,
      lastUpdated: null,
      status: 'not-started',
    };
  }
  
  /**
   * Save checkpoint data
   */
  async save(checkpointData) {
    const data = {
      ...checkpointData,
      projectKey: this.projectKey,
      lastUpdated: new Date().toISOString(),
    };
    
    await writeJSON(this.checkpointFile, data);
    logger.debug(`Checkpoint saved for ${this.projectKey}`, {
      lastIssueKey: data.lastIssueKey,
      processedCount: data.processedCount,
    });
  }
  
  /**
   * Update checkpoint with new progress
   */
  async update(updates) {
    const current = await this.load();
    const updated = { ...current, ...updates };
    await this.save(updated);
  }
  
  /**
   * Mark scraping as complete
   */
  async markComplete() {
    await this.update({
      status: 'completed',
      completedAt: new Date().toISOString(),
    });
  }
  
  /**
   * Mark scraping as failed
   */
  async markFailed(error) {
    await this.update({
      status: 'failed',
      error: error.message,
      failedAt: new Date().toISOString(),
    });
  }
  
  /**
   * Mark scraping as in progress
   */
  async markInProgress() {
    await this.update({
      status: 'in-progress',
      startedAt: new Date().toISOString(),
    });
  }
  
  /**
   * Reset checkpoint
   */
  async reset() {
    await this.save({
      projectKey: this.projectKey,
      lastIssueKey: null,
      lastIssueId: null,
      processedCount: 0,
      totalCount: 0,
      lastUpdated: null,
      status: 'not-started',
    });
    logger.info(`Checkpoint reset for ${this.projectKey}`);
  }
  
  /**
   * Get checkpoint status
   */
  async getStatus() {
    return await this.load();
  }
}
