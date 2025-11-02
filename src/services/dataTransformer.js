import path from 'path';
import { config } from '../config/config.js';
import { logger } from '../utils/logger.js';
import { sanitizeText, htmlToText, appendJSONL, ensureDir } from '../utils/helpers.js';

/**
 * Transform raw Jira data into LLM-ready format
 */
export class DataTransformer {
  constructor() {
    this.outputDir = config.storage.outputDir;
  }
  
  /**
   * Initialize output directory
   */
  async init() {
    await ensureDir(this.outputDir);
  }
  
  /**
   * Extract metadata from issue
   */
  extractMetadata(issue) {
    const fields = issue.fields || {};
    
    return {
      issueKey: issue.key,
      issueId: issue.id,
      project: fields.project?.key,
      projectName: fields.project?.name,
      issueType: fields.issuetype?.name,
      status: fields.status?.name,
      priority: fields.priority?.name,
      resolution: fields.resolution?.name,
      reporter: fields.reporter?.displayName || fields.reporter?.name,
      assignee: fields.assignee?.displayName || fields.assignee?.name,
      created: fields.created,
      updated: fields.updated,
      resolved: fields.resolutiondate,
      labels: fields.labels || [],
      components: (fields.components || []).map(c => c.name),
      versions: (fields.versions || []).map(v => v.name),
      fixVersions: (fields.fixVersions || []).map(v => v.name),
    };
  }
  
  /**
   * Extract and clean description
   */
  extractDescription(issue) {
    const fields = issue.fields || {};
    const renderedFields = issue.renderedFields || {};
    
    // Prefer rendered description, fallback to plain text
    let description = renderedFields.description || fields.description || '';
    
    if (typeof description === 'string') {
      description = htmlToText(description);
    }
    
    return sanitizeText(description);
  }
  
  /**
   * Extract comments
   */
  extractComments(issue) {
    const fields = issue.fields || {};
    const comment = fields.comment || {};
    const comments = comment.comments || [];
    
    return comments.map(c => ({
      id: c.id,
      author: c.author?.displayName || c.author?.name,
      body: sanitizeText(htmlToText(c.body || '')),
      created: c.created,
      updated: c.updated,
    }));
  }
  
  /**
   * Generate derived tasks for LLM training
   */
  generateDerivedTasks(metadata, description, comments) {
    const tasks = [];
    
    // Task 1: Issue Summarization
    if (description) {
      tasks.push({
        task_type: 'summarization',
        instruction: 'Summarize the following Jira issue:',
        input: `Title: ${metadata.issueKey}\nDescription: ${description}`,
        context: {
          issueType: metadata.issueType,
          status: metadata.status,
          priority: metadata.priority,
        },
      });
    }
    
    // Task 2: Issue Classification
    tasks.push({
      task_type: 'classification',
      instruction: 'Classify the type and priority of this issue:',
      input: description,
      output: {
        type: metadata.issueType,
        priority: metadata.priority,
        labels: metadata.labels,
      },
    });
    
    // Task 3: Question Answering
    if (comments.length > 0) {
      tasks.push({
        task_type: 'question_answering',
        instruction: 'Based on the issue discussion, answer questions about the problem:',
        context: description,
        discussion: comments.map(c => `${c.author}: ${c.body}`).join('\n\n'),
      });
    }
    
    // Task 4: Status Prediction
    tasks.push({
      task_type: 'status_prediction',
      instruction: 'Predict the resolution status based on the issue description:',
      input: description,
      output: {
        status: metadata.status,
        resolution: metadata.resolution,
      },
    });
    
    // Task 5: Component Identification
    if (metadata.components.length > 0) {
      tasks.push({
        task_type: 'component_identification',
        instruction: 'Identify the components affected by this issue:',
        input: description,
        output: metadata.components,
      });
    }
    
    return tasks;
  }
  
  /**
   * Transform a single issue into LLM training format
   */
  transformIssue(issue) {
    try {
      const metadata = this.extractMetadata(issue);
      const description = this.extractDescription(issue);
      const comments = this.extractComments(issue);
      const derivedTasks = this.generateDerivedTasks(metadata, description, comments);
      
      return {
        metadata,
        content: {
          description,
          comments,
        },
        derived_tasks: derivedTasks,
        raw_url: `${config.jira.baseUrl}/browse/${issue.key}`,
        scraped_at: new Date().toISOString(),
      };
    } catch (error) {
      logger.error(`Error transforming issue ${issue.key}`, {
        error: error.message,
      });
      return null;
    }
  }
  
  /**
   * Save transformed issue to JSONL file
   */
  async saveIssue(projectKey, transformedIssue) {
    if (!transformedIssue) return;
    
    const outputFile = path.join(
      this.outputDir,
      `${projectKey.toLowerCase()}_llm_dataset.jsonl`
    );
    
    await appendJSONL(outputFile, transformedIssue);
  }
  
  /**
   * Batch transform and save issues
   */
  async transformAndSaveBatch(projectKey, issues) {
    let successCount = 0;
    let errorCount = 0;
    
    for (const issue of issues) {
      try {
        const transformed = this.transformIssue(issue);
        if (transformed) {
          await this.saveIssue(projectKey, transformed);
          successCount++;
        } else {
          errorCount++;
        }
      } catch (error) {
        logger.error(`Error processing issue ${issue.key}`, {
          error: error.message,
        });
        errorCount++;
      }
    }
    
    return { successCount, errorCount };
  }
}

export const dataTransformer = new DataTransformer();
