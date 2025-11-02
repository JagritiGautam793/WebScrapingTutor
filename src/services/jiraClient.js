import axios from 'axios';
import axiosRetry from 'axios-retry';
import { config } from '../config/config.js';
import { logger } from '../utils/logger.js';
import { sleep } from '../utils/helpers.js';

/**
 * Create an axios instance with retry logic and rate limiting
 */
class JiraApiClient {
  constructor() {
    this.baseUrl = `${config.jira.baseUrl}/${config.jira.apiVersion}`;
    this.requestQueue = [];
    this.lastRequestTime = 0;
    this.requestDelayMs = config.rateLimit.requestDelayMs;
    
    // Create axios instance
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });
    
    // Configure retry logic
    axiosRetry(this.client, {
      retries: config.retry.maxRetries,
      retryDelay: (retryCount) => {
        const delay = config.retry.retryDelayMs * Math.pow(config.retry.backoffMultiplier, retryCount - 1);
        logger.warn(`Retry attempt ${retryCount}, waiting ${delay}ms`);
        return delay;
      },
      retryCondition: (error) => {
        // Retry on network errors or 5xx errors
        if (axiosRetry.isNetworkOrIdempotentRequestError(error)) {
          return true;
        }
        
        // Retry on rate limit (429) or server errors (5xx)
        if (error.response) {
          const status = error.response.status;
          if (status === 429 || (status >= 500 && status < 600)) {
            logger.warn(`Retrying due to status ${status}`);
            return true;
          }
        }
        
        return false;
      },
      onRetry: (retryCount, error, requestConfig) => {
        logger.warn(`Retrying request to ${requestConfig.url}`, {
          attempt: retryCount,
          error: error.message,
        });
      },
    });
    
    // Add response interceptor for logging
    this.client.interceptors.response.use(
      (response) => {
        logger.debug(`API Success: ${response.config.url}`, {
          status: response.status,
        });
        return response;
      },
      (error) => {
        if (error.response) {
          logger.error(`API Error: ${error.config?.url}`, {
            status: error.response.status,
            message: error.message,
          });
        } else {
          logger.error(`Network Error: ${error.config?.url}`, {
            message: error.message,
          });
        }
        throw error;
      }
    );
  }
  
  /**
   * Rate-limited request wrapper
   */
  async request(url, options = {}) {
    // Implement rate limiting
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    
    if (timeSinceLastRequest < this.requestDelayMs) {
      const waitTime = this.requestDelayMs - timeSinceLastRequest;
      logger.debug(`Rate limiting: waiting ${waitTime}ms`);
      await sleep(waitTime);
    }
    
    this.lastRequestTime = Date.now();
    
    try {
      const response = await this.client.request({
        url,
        ...options,
      });
      return response.data;
    } catch (error) {
      // Handle 429 with longer delay
      if (error.response?.status === 429) {
        const retryAfter = error.response.headers['retry-after'];
        const waitTime = retryAfter ? parseInt(retryAfter) * 1000 : 60000;
        logger.warn(`Rate limited (429), waiting ${waitTime}ms before retry`);
        await sleep(waitTime);
        return this.request(url, options);
      }
      throw error;
    }
  }
  
  /**
   * Search for issues using JQL
   */
  async searchIssues(jql, startAt = 0, maxResults = 50) {
    const params = {
      jql,
      startAt,
      maxResults,
      fields: '*all',
      expand: 'changelog,renderedFields',
    };
    
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/search?${queryString}`);
  }
  
  /**
   * Get issue details by key
   */
  async getIssue(issueKey) {
    return this.request(`/issue/${issueKey}?expand=changelog,renderedFields`);
  }
  
  /**
   * Get comments for an issue
   */
  async getComments(issueKey, startAt = 0, maxResults = 50) {
    return this.request(`/issue/${issueKey}/comment?startAt=${startAt}&maxResults=${maxResults}`);
  }
  
  /**
   * Get project details
   */
  async getProject(projectKey) {
    return this.request(`/project/${projectKey}`);
  }
  
  /**
   * Get all issues for a project with pagination
   */
  async *getAllIssuesForProject(projectKey, batchSize = 50) {
    let startAt = 0;
    let total = null;
    
    const jql = `project = ${projectKey} ORDER BY created ASC`;
    
    while (total === null || startAt < total) {
      logger.info(`Fetching issues for ${projectKey}`, {
        startAt,
        batchSize,
        progress: total ? `${startAt}/${total}` : 'unknown',
      });
      
      try {
        const result = await this.searchIssues(jql, startAt, batchSize);
        
        if (total === null) {
          total = result.total;
          logger.info(`Total issues for ${projectKey}: ${total}`);
        }
        
        if (result.issues && result.issues.length > 0) {
          yield {
            issues: result.issues,
            total,
            startAt,
            fetched: result.issues.length,
          };
          
          startAt += result.issues.length;
        } else {
          break;
        }
      } catch (error) {
        logger.error(`Error fetching issues for ${projectKey}`, {
          error: error.message,
          startAt,
        });
        throw error;
      }
    }
  }
}

export const jiraClient = new JiraApiClient();
