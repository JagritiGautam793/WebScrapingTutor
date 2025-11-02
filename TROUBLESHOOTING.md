# Troubleshooting Guide

## Common Issues and Solutions

### Installation Issues

#### Issue: pnpm not found
```
Error: pnpm: command not found
```

**Solution:**
```bash
# Install pnpm globally
npm install -g pnpm

# Or use npm instead
npm install
```

#### Issue: Node version too old
```
Error: Requires Node.js >= 18
```

**Solution:**
```bash
# Check your Node version
node --version

# Install latest Node.js from nodejs.org
# Or use nvm
nvm install 18
nvm use 18
```

---

### Connection Issues

#### Issue: Cannot connect to Jira
```
Error: connect ETIMEDOUT
```

**Solution:**
1. Check your internet connection
2. Verify Jira URL in `.env`:
   ```env
   JIRA_BASE_URL=https://issues.apache.org/jira
   ```
3. Test connectivity:
   ```bash
   curl https://issues.apache.org/jira/rest/api/2/project/KAFKA
   ```
4. Check if behind corporate firewall/proxy

**Proxy Setup:**
```bash
# Set proxy environment variables
export HTTP_PROXY=http://proxy.company.com:8080
export HTTPS_PROXY=http://proxy.company.com:8080
```

#### Issue: Timeout errors
```
Error: timeout of 30000ms exceeded
```

**Solution:**
1. Increase timeout in `jiraClient.js`:
   ```javascript
   timeout: 60000, // 60 seconds
   ```
2. Check network stability
3. Reduce batch size to decrease response time

---

### Rate Limiting Issues

#### Issue: Too many 429 errors
```
Warn: Rate limited (429), waiting...
```

**Solution:**
1. Increase delay between requests in `.env`:
   ```env
   REQUEST_DELAY_MS=2000
   ```
2. Reduce batch size:
   ```bash
   curl -X POST http://localhost:3000/api/scrape/start/KAFKA \
     -H "Content-Type: application/json" \
     -d '{"batchSize": 25}'
   ```
3. Check if multiple instances are running
4. Wait and let the system handle it automatically

---

### Scraping Issues

#### Issue: Scraping stuck/not progressing
```
Last update: 30 minutes ago
```

**Solution:**
1. Check logs for errors:
   ```bash
   tail -f logs/combined.log
   tail -f logs/error.log
   ```
2. Check status:
   ```bash
   pnpm run scrape status KAFKA
   ```
3. If truly stuck, restart:
   ```bash
   # Stop any running processes
   # Then restart
   pnpm run scrape scrape KAFKA
   ```

#### Issue: Checkpoint not resuming
```
Starting from beginning instead of checkpoint
```

**Solution:**
1. Verify checkpoint file exists:
   ```bash
   ls -la checkpoints/
   ```
2. Check checkpoint file is valid JSON:
   ```bash
   cat checkpoints/kafka_checkpoint.json | jq
   ```
3. Ensure `resume: true` is set:
   ```bash
   curl -X POST http://localhost:3000/api/scrape/start/KAFKA \
     -d '{"resume": true}'
   ```

#### Issue: Data not being saved
```
No output files created
```

**Solution:**
1. Check output directory exists:
   ```bash
   ls -la output/
   ```
2. Check disk space:
   ```bash
   df -h
   ```
3. Verify write permissions:
   ```bash
   chmod -R 755 output/
   ```
4. Check logs for write errors:
   ```bash
   grep "ENOSPC\|EACCES" logs/error.log
   ```

---

### Performance Issues

#### Issue: Scraping too slow
```
Estimated time: 48 hours
```

**Solution:**
1. Increase batch size:
   ```env
   # In .env or via API
   {"batchSize": 100}
   ```
2. Reduce delay:
   ```env
   REQUEST_DELAY_MS=500
   ```
3. Check network speed
4. Ensure no rate limiting happening

#### Issue: High memory usage
```
Memory usage: 2GB+
```

**Solution:**
1. Reduce batch size:
   ```env
   {"batchSize": 25}
   ```
2. Restart the scraper periodically
3. Check for memory leaks in logs
4. Increase system swap space

#### Issue: High CPU usage
```
CPU: 100%
```

**Solution:**
1. This is normal during transformation
2. Reduce concurrent operations
3. Add delays between batches
4. Check for infinite loops in logs

---

### Data Quality Issues

#### Issue: Empty descriptions
```
description: ""
```

**Solution:**
This is expected for some issues. The scraper handles this gracefully:
- Check `raw_url` to verify on Jira website
- Some issues genuinely have no description
- Filter empty descriptions in post-processing if needed

#### Issue: Malformed JSON in output
```
Error: Unexpected token in JSON
```

**Solution:**
1. Check the specific line:
   ```bash
   jq . output/kafka_llm_dataset.jsonl
   ```
2. The scraper sanitizes data, but if issues persist:
   - Check logs for transformation errors
   - Report the issue with the issue key
   - Skip the problematic line in post-processing

#### Issue: HTML tags in text
```
content: "<p>Some text</p>"
```

**Solution:**
The scraper should convert HTML to text. If not:
1. Check if `htmlToText` function is working
2. Some HTML might slip through - enhance the function:
   ```javascript
   // Add more HTML tag patterns
   .replace(/<li>/gi, '\n- ')
   ```

---

### API Issues

#### Issue: API server won't start
```
Error: Port 3000 already in use
```

**Solution:**
1. Change port in `.env`:
   ```env
   PORT=3001
   ```
2. Or kill existing process:
   ```bash
   # Find process
   lsof -i :3000
   
   # Kill it
   kill -9 <PID>
   ```

#### Issue: API returns 404
```
404 - Endpoint not found
```

**Solution:**
1. Check the URL is correct
2. Ensure server is running:
   ```bash
   curl http://localhost:3000/api/scrape/health
   ```
3. Check available endpoints:
   ```bash
   curl http://localhost:3000/
   ```

---

### File System Issues

#### Issue: Permission denied
```
Error: EACCES: permission denied
```

**Solution:**
```bash
# Fix permissions
chmod -R 755 .
sudo chown -R $USER:$USER .

# Or run specific directories
chmod -R 755 data/ checkpoints/ output/ logs/
```

#### Issue: Disk full
```
Error: ENOSPC: no space left on device
```

**Solution:**
1. Check disk space:
   ```bash
   df -h
   ```
2. Clean up old files:
   ```bash
   # Clean old logs
   rm logs/*.log
   
   # Clean old checkpoints
   rm checkpoints/*_checkpoint.json
   ```
3. Move output to external drive
4. Compress old JSONL files:
   ```bash
   gzip output/*.jsonl
   ```

---

### Logging Issues

#### Issue: Log files not created
```
No logs/ directory
```

**Solution:**
```bash
# Create logs directory
mkdir -p logs

# Verify write permissions
chmod 755 logs/

# Restart the scraper
```

#### Issue: Log files too large
```
combined.log: 5GB
```

**Solution:**
1. Implement log rotation in `logger.js`:
   ```javascript
   new winston.transports.File({
     filename: 'logs/combined.log',
     maxsize: 10485760, // 10MB
     maxFiles: 5,
   })
   ```
2. Or manually rotate:
   ```bash
   mv logs/combined.log logs/combined.log.old
   gzip logs/combined.log.old
   ```

---

### Configuration Issues

#### Issue: Environment variables not loaded
```
Using default values
```

**Solution:**
1. Verify `.env` file exists:
   ```bash
   ls -la .env
   ```
2. Check file format (no spaces around =):
   ```env
   JIRA_PROJECTS=KAFKA,SPARK,HADOOP
   # Not: JIRA_PROJECTS = KAFKA, SPARK, HADOOP
   ```
3. Restart the application after changes

#### Issue: Invalid project key
```
Error: Project not found
```

**Solution:**
1. Verify project exists on Jira:
   ```bash
   curl https://issues.apache.org/jira/rest/api/2/project/KAFKA
   ```
2. Check spelling in `.env`
3. Use uppercase project keys
4. List valid projects:
   ```bash
   curl https://issues.apache.org/jira/rest/api/2/project | jq '.[].key'
   ```

---

### Recovery Procedures

#### Procedure: Complete Reset
```bash
# Stop all running processes
pkill -f "node src"

# Remove all checkpoints
rm -rf checkpoints/*

# Remove output (optional)
rm -rf output/*

# Clear logs
rm -rf logs/*.log

# Restart fresh
pnpm run scrape scrape-all
```

#### Procedure: Recover from Crash
```bash
# Check what was being scraped
cat checkpoints/*_checkpoint.json | jq

# Check last processed issue
cat checkpoints/kafka_checkpoint.json | jq '.lastIssueKey'

# Resume automatically
pnpm run scrape scrape KAFKA
```

#### Procedure: Verify Data Integrity
```bash
# Check if JSONL is valid
cat output/kafka_llm_dataset.jsonl | while read line; do
  echo "$line" | jq . > /dev/null || echo "Invalid JSON"
done

# Count total issues
wc -l output/*.jsonl

# Sample random issue
shuf -n 1 output/kafka_llm_dataset.jsonl | jq
```

---

### Debug Mode

Enable verbose logging for troubleshooting:

**In `.env`:**
```env
LOG_LEVEL=debug
```

**Or programmatically:**
```javascript
import { logger } from './src/utils/logger.js';
logger.level = 'debug';
```

**View debug logs:**
```bash
tail -f logs/combined.log | grep DEBUG
```

---

### Getting Help

If issues persist:

1. **Check logs:**
   ```bash
   tail -100 logs/error.log
   tail -100 logs/combined.log
   ```

2. **Check system resources:**
   ```bash
   top
   df -h
   free -h
   ```

3. **Verify setup:**
   ```bash
   pnpm test
   ```

4. **Test connectivity:**
   ```bash
   curl -v https://issues.apache.org/jira/rest/api/2/project/KAFKA
   ```

5. **Check Node/pnpm versions:**
   ```bash
   node --version
   pnpm --version
   ```

---

### Prevention Tips

1. **Monitor disk space** before starting large scrapes
2. **Use screen/tmux** for long-running scrapes
3. **Set up log rotation** for production
4. **Regular checkpoints** are automatic, but verify they're saving
5. **Test with small batches** first (batchSize: 10)
6. **Monitor API rate limits** via logs
7. **Keep backups** of checkpoint files

---

### Emergency Commands

```bash
# Stop everything
pkill -f "node src"

# Check what's running
ps aux | grep node

# Free up disk space immediately
rm logs/*.log
gzip output/*.jsonl

# Restart with minimal settings
PORT=3000 REQUEST_DELAY_MS=2000 node src/index.js

# Quick status check
curl http://localhost:3000/api/scrape/status | jq
```

---

## Still Having Issues?

1. Review the [README.md](README.md) for setup instructions
2. Check [ARCHITECTURE.md](ARCHITECTURE.md) for system design
3. Review [API.md](API.md) for API usage
4. Run the test script: `pnpm test`
5. Check GitHub issues or create a new one with:
   - Error message
   - Relevant logs
   - System information (OS, Node version)
   - Steps to reproduce
