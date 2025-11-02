#!/usr/bin/env node

import { jiraScraper } from './services/jiraScraper.js';
import { logger } from './utils/logger.js';
import { config } from './config/config.js';
import { ensureDir } from './utils/helpers.js';

async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  const projectKey = args[1]?.toUpperCase();
  
  try {
    // Create necessary directories
    await ensureDir(config.storage.dataDir);
    await ensureDir(config.storage.checkpointDir);
    await ensureDir(config.storage.outputDir);
    await ensureDir('logs');
    
    // Initialize scraper
    await jiraScraper.init();
    
    console.log('\n==============================================');
    console.log('🔧 Jira Scraper CLI');
    console.log('==============================================\n');
    
    switch (command) {
      case 'scrape-all':
        console.log('🚀 Starting scrape for all projects...');
        console.log(`📊 Projects: ${config.jira.projects.join(', ')}\n`);
        
        const allResults = await jiraScraper.scrapeAll({ resume: true });
        
        console.log('\n==============================================');
        console.log('✅ Scraping Complete!');
        console.log('==============================================');
        allResults.forEach(result => {
          if (result.success) {
            console.log(`✓ ${result.projectKey}: ${result.processedCount} issues processed`);
          } else {
            console.log(`✗ ${result.projectKey}: Failed - ${result.error}`);
          }
        });
        console.log('==============================================\n');
        break;
      
      case 'scrape':
        if (!projectKey) {
          console.error('❌ Error: Please provide a project key');
          console.log('Usage: npm run scrape scrape <PROJECT_KEY>\n');
          process.exit(1);
        }
        
        console.log(`🚀 Starting scrape for project: ${projectKey}\n`);
        
        const result = await jiraScraper.scrapeProject(projectKey, { resume: true });
        
        console.log('\n==============================================');
        console.log('✅ Scraping Complete!');
        console.log('==============================================');
        console.log(`📊 Processed: ${result.processedCount} issues`);
        console.log(`❌ Errors: ${result.errorCount}`);
        console.log(`📁 Output: ${config.storage.outputDir}/${projectKey.toLowerCase()}_llm_dataset.jsonl`);
        console.log('==============================================\n');
        break;
      
      case 'status':
        if (!projectKey) {
          console.log('📊 Status for all projects:\n');
          const allStatus = jiraScraper.getAllStatus();
          
          if (Object.keys(allStatus).length === 0) {
            console.log('No active scraping sessions.\n');
          } else {
            for (const [key, status] of Object.entries(allStatus)) {
              console.log(`Project: ${key}`);
              console.log(`  Status: ${status.status}`);
              if (status.stats) {
                console.log(`  Processed: ${status.stats.processedCount}/${status.stats.totalIssues}`);
                console.log(`  Errors: ${status.stats.errorCount}`);
              }
              console.log('');
            }
          }
        } else {
          const status = await jiraScraper.getCheckpointStatus(projectKey);
          
          console.log(`📊 Status for project: ${projectKey}\n`);
          console.log(`Status: ${status.status}`);
          console.log(`Processed: ${status.processedCount}/${status.totalCount}`);
          console.log(`Last Issue: ${status.lastIssueKey || 'N/A'}`);
          console.log(`Last Updated: ${status.lastUpdated || 'N/A'}\n`);
        }
        break;
      
      default:
        console.log('Available commands:');
        console.log('  scrape-all              - Scrape all configured projects');
        console.log('  scrape <PROJECT_KEY>    - Scrape a specific project');
        console.log('  status [PROJECT_KEY]    - Check scraping status');
        console.log('\nExamples:');
        console.log('  npm run scrape scrape-all');
        console.log('  npm run scrape scrape KAFKA');
        console.log('  npm run scrape status');
        console.log('  npm run scrape status KAFKA\n');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    logger.error('CLI error', {
      error: error.message,
      stack: error.stack,
    });
    process.exit(1);
  }
}

main();
