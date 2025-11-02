#!/usr/bin/env node

/**
 * Test script to verify the setup and connectivity
 */

import { jiraClient } from './src/services/jiraClient.js';
import { logger } from './src/utils/logger.js';
import { config } from './src/config/config.js';

console.log('\n==============================================');
console.log('🧪 Jira Scraper Setup Test');
console.log('==============================================\n');

async function testConfiguration() {
  console.log('1. Testing Configuration...');
  console.log(`   Base URL: ${config.jira.baseUrl}`);
  console.log(`   Projects: ${config.jira.projects.join(', ')}`);
  console.log(`   Rate Limit: ${config.rateLimit.maxRequestsPerMinute} req/min`);
  console.log('   ✅ Configuration loaded\n');
}

async function testJiraConnectivity() {
  console.log('2. Testing Jira API Connectivity...');
  
  try {
    const projectKey = config.jira.projects[0];
    console.log(`   Fetching project info for ${projectKey}...`);
    
    const project = await jiraClient.getProject(projectKey);
    
    console.log(`   ✅ Connected successfully!`);
    console.log(`   Project: ${project.name}`);
    console.log(`   Key: ${project.key}`);
    console.log(`   Lead: ${project.lead?.displayName || 'N/A'}\n`);
    
    return true;
  } catch (error) {
    console.error(`   ❌ Failed to connect: ${error.message}\n`);
    return false;
  }
}

async function testIssueFetch() {
  console.log('3. Testing Issue Fetch...');
  
  try {
    const projectKey = config.jira.projects[0];
    console.log(`   Fetching first 5 issues from ${projectKey}...`);
    
    const result = await jiraClient.searchIssues(
      `project = ${projectKey} ORDER BY created DESC`,
      0,
      5
    );
    
    console.log(`   ✅ Fetched successfully!`);
    console.log(`   Total issues in project: ${result.total}`);
    console.log(`   Fetched: ${result.issues.length} issues`);
    
    if (result.issues.length > 0) {
      const issue = result.issues[0];
      console.log(`\n   Sample Issue:`);
      console.log(`   - Key: ${issue.key}`);
      console.log(`   - Type: ${issue.fields.issuetype?.name}`);
      console.log(`   - Status: ${issue.fields.status?.name}`);
      console.log(`   - Summary: ${issue.fields.summary?.substring(0, 60)}...`);
    }
    
    console.log('');
    return true;
  } catch (error) {
    console.error(`   ❌ Failed to fetch issues: ${error.message}\n`);
    return false;
  }
}

async function testDirectoryCreation() {
  console.log('4. Testing Directory Creation...');
  
  try {
    const fs = await import('fs/promises');
    const dirs = [
      config.storage.dataDir,
      config.storage.checkpointDir,
      config.storage.outputDir,
      'logs',
    ];
    
    for (const dir of dirs) {
      try {
        await fs.access(dir);
        console.log(`   ✅ ${dir} exists`);
      } catch {
        await fs.mkdir(dir, { recursive: true });
        console.log(`   ✅ ${dir} created`);
      }
    }
    
    console.log('');
    return true;
  } catch (error) {
    console.error(`   ❌ Failed to create directories: ${error.message}\n`);
    return false;
  }
}

async function runTests() {
  const results = {
    config: false,
    connectivity: false,
    issueFetch: false,
    directories: false,
  };
  
  try {
    await testConfiguration();
    results.config = true;
    
    results.connectivity = await testJiraConnectivity();
    
    if (results.connectivity) {
      results.issueFetch = await testIssueFetch();
    }
    
    results.directories = await testDirectoryCreation();
    
    console.log('==============================================');
    console.log('📊 Test Results:');
    console.log('==============================================');
    console.log(`Configuration:     ${results.config ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Connectivity:      ${results.connectivity ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Issue Fetch:       ${results.issueFetch ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Directory Setup:   ${results.directories ? '✅ PASS' : '❌ FAIL'}`);
    console.log('==============================================\n');
    
    const allPassed = Object.values(results).every(r => r === true);
    
    if (allPassed) {
      console.log('🎉 All tests passed! Your setup is ready to go.');
      console.log('\nNext steps:');
      console.log('  1. Start scraping: pnpm run scrape scrape-all');
      console.log('  2. Or start the API server: pnpm start\n');
    } else {
      console.log('⚠️  Some tests failed. Please check the errors above.\n');
      process.exit(1);
    }
  } catch (error) {
    console.error('\n❌ Test suite failed:', error.message);
    logger.error('Test suite error', { error: error.stack });
    process.exit(1);
  }
}

runTests();
