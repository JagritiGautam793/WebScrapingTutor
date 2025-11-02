# Quick Start Guide

## Initial Setup (5 minutes)

### 1. Install Dependencies
```bash
pnpm install
```

### 2. Configure Projects
The default configuration scrapes three Apache projects: KAFKA, SPARK, and HADOOP.
To change projects, edit `.env`:

```env
JIRA_PROJECTS=KAFKA,SPARK,HADOOP
```

### 3. Start Scraping

**Option A: Using CLI (Recommended)**
```bash
# Scrape all projects
pnpm run scrape scrape-all

# Or scrape a single project
pnpm run scrape scrape KAFKA
```

**Option B: Using API Server**
```bash
# Terminal 1: Start server
pnpm start

# Terminal 2: Trigger scraping
curl -X POST http://localhost:3000/api/scrape/start
```

### 4. Check Progress

**CLI:**
```bash
pnpm run scrape status
pnpm run scrape status KAFKA
```

**API:**
```bash
curl http://localhost:3000/api/scrape/status
curl http://localhost:3000/api/scrape/status/KAFKA
```

### 5. Find Your Data

Output files are stored in `output/` directory:
- `output/kafka_llm_dataset.jsonl`
- `output/spark_llm_dataset.jsonl`
- `output/hadoop_llm_dataset.jsonl`

Each line is a JSON object ready for LLM training!

## Common Tasks

### Resume Interrupted Scraping
The system automatically resumes from the last checkpoint:
```bash
pnpm run scrape scrape KAFKA
```

### Reset and Start Fresh
Delete the checkpoint file:
```bash
rm checkpoints/kafka_checkpoint.json
pnpm run scrape scrape KAFKA
```

### Change Batch Size
Larger batches = faster but more memory:
```bash
curl -X POST http://localhost:3000/api/scrape/start/KAFKA \
  -H "Content-Type: application/json" \
  -d '{"batchSize": 100}'
```

### View Logs
```bash
# All logs
tail -f logs/combined.log

# Errors only
tail -f logs/error.log
```

## Estimated Times

Based on default configuration (50 issues/batch, 1s delay):

| Project | Estimated Issues | Estimated Time |
|---------|-----------------|----------------|
| KAFKA   | ~15,000         | ~5-6 hours     |
| SPARK   | ~25,000         | ~8-10 hours    |
| HADOOP  | ~30,000         | ~10-12 hours   |

**Note**: Times vary based on network speed and API response times.

## Troubleshooting

### "Rate Limited" Errors
Increase delay in `.env`:
```env
REQUEST_DELAY_MS=2000
```

### Memory Issues
Reduce batch size via API:
```json
{"batchSize": 25}
```

### Slow Progress
Check logs for errors:
```bash
tail -f logs/error.log
```

### Network Errors
System will auto-retry. Check your internet connection.

## Understanding the Output Format

### Raw JSON Structure

Each line in the JSONL output file contains a complete JSON object with three main sections:

1. **metadata**: Issue metadata (title, status, project, reporter, assignee, labels, etc.)
2. **content**: Description and comments (as plain text, HTML converted)
3. **derived_tasks**: 5 types of LLM training tasks (summarization, classification, QA, status prediction, component identification)

**Example**: See `example_output.json` for a fully formatted sample.

### Verify Output Format
```bash
# View first record from output
head -n 1 output/kafka_llm_dataset.jsonl | jq '.'

# Check metadata structure
head -n 1 output/kafka_llm_dataset.jsonl | jq '.metadata'

# Check derived tasks
head -n 1 output/kafka_llm_dataset.jsonl | jq '.derived_tasks'

# Count total records
wc -l output/kafka_llm_dataset.jsonl
```

## Testing & Verification

### 1. Test Request Failures, Retries & Timeouts

**Simulate Network Issues:**
```bash
# Start scraping and monitor retry behavior
pnpm run scrape scrape KAFKA

# Watch logs for retry attempts
tail -f logs/combined.log | grep -i "retry"
```

**What to look for in logs:**
```
[warn]: Retry attempt 1, waiting 2000ms
[warn]: Retrying request to /search?jql=...
[warn]: Attempt 2 failed, retrying in 4000ms...
```

**Check timeout handling:**
```bash
# View timeout errors in logs
grep -i "timeout" logs/error.log

# Check for network errors
grep -i "network error" logs/combined.log
```

### 2. Test HTTP 429 (Rate Limit) Handling

**Monitor rate limit responses:**
```bash
# Watch for 429 responses in real-time
tail -f logs/combined.log | grep "429\|Rate limit"
```

**Expected behavior in logs:**
```
[warn]: Retrying due to status 429
[warn]: Rate limited (429), waiting 60000ms before retry
[warn]: Rate limiting: waiting 1000ms
```

**Verify rate limiting is working:**
```bash
# Check request timing in logs
grep "Rate limiting" logs/combined.log | tail -20
```

### 3. Test 5xx Server Errors

**Monitor server error handling:**
```bash
# Watch for 5xx responses
tail -f logs/combined.log | grep "5[0-9][0-9]\|server error"
```

**Check retry pattern:**
```bash
# View all 5xx errors and retries
grep -E "status [5][0-9][0-9]|Retrying due to status" logs/combined.log
```

**Expected log entries:**
```
[warn]: Retrying due to status 503
[error]: API Error: /issue/KAFKA-123 {"status":502,"message":"Bad Gateway"}
[warn]: Retry attempt 3, waiting 8000ms
```

### 4. Test Empty or Malformed Data Handling

**Check data sanitization:**
```bash
# View transformation errors
grep "Error transforming issue" logs/error.log

# Check for malformed data handling
grep -i "malformed\|invalid\|sanitize" logs/combined.log
```

**Verify null handling:**
```bash
# Check for null field handling in output
grep -c "null" output/kafka_llm_dataset.jsonl

# View issues with missing descriptions
jq 'select(.content.description == "")' output/kafka_llm_dataset.jsonl | head -5
```

**Test HTML conversion:**
```bash
# Verify HTML is converted to plain text (no <tags>)
grep "<[^>]*>" output/kafka_llm_dataset.jsonl
# Should return nothing if HTML is properly converted
```

### 5. Test Pagination

**Monitor pagination in action:**
```bash
# Watch pagination progress
tail -f logs/combined.log | grep "Fetching issues\|progress"
```

**Expected log output:**
```
[info]: Fetching issues for KAFKA {"startAt":0,"batchSize":50,"progress":"0/15000"}
[info]: Fetching issues for KAFKA {"startAt":50,"batchSize":50,"progress":"50/15000"}
[info]: Fetching issues for KAFKA {"startAt":100,"batchSize":50,"progress":"100/15000"}
```

**Verify complete pagination:**
```bash
# Check total issues fetched
grep "Total issues for KAFKA" logs/combined.log

# Verify all batches processed
grep "Processing batch for KAFKA" logs/combined.log | wc -l
```

### 6. Test Rate Limits Configuration

**View current rate limiting:**
```bash
# Check rate limit settings
grep "Rate limiting" logs/combined.log | head -10
```

**Test with different rate limits:**
```bash
# Edit .env to change delay
# REQUEST_DELAY_MS=2000  # Slower, more conservative

# Restart and monitor timing
pnpm run scrape scrape KAFKA &
tail -f logs/combined.log | grep "Rate limiting"
```

**Measure actual request rate:**
```bash
# Count requests per minute
grep "API Success" logs/combined.log | tail -100 | head -60
```

### 7. Test Resumable Scraping (Checkpoints)

**Test interruption recovery:**

**Step 1: Start scraping**
```bash
pnpm run scrape scrape KAFKA
```

**Step 2: Interrupt (Ctrl+C) after a few batches**

**Step 3: Check checkpoint was saved**
```bash
cat checkpoints/kafka_checkpoint.json | jq '.'
```

**Expected checkpoint structure:**
```json
{
  "projectKey": "KAFKA",
  "lastIssueKey": "KAFKA-1234",
  "lastIssueId": "12345",
  "processedCount": 150,
  "totalCount": 15000,
  "status": "in-progress",
  "lastUpdated": "2025-11-02T12:30:00.000Z"
}
```

**Step 4: Resume scraping**
```bash
pnpm run scrape scrape KAFKA
```

**Step 5: Verify it resumed from checkpoint**
```bash
# Should see "Loaded checkpoint" in logs
grep "Loaded checkpoint for KAFKA" logs/combined.log | tail -1
```

**Expected log output:**
```
[info]: Loaded checkpoint for KAFKA {"lastIssueKey":"KAFKA-1234","processedCount":150}
[info]: Fetching issues for KAFKA {"startAt":150,"batchSize":50,"progress":"150/15000"}
```

**Test checkpoint reset:**
```bash
# Reset checkpoint to start fresh
rm checkpoints/kafka_checkpoint.json

# Or via code (check checkpoint status first)
pnpm run scrape status KAFKA
```

### 8. View Real-time Scraping Status

**Check status during scraping:**
```bash
# Terminal 1: Start scraping
pnpm run scrape scrape KAFKA

# Terminal 2: Monitor status
watch -n 5 'curl -s http://localhost:3000/api/scrape/status/KAFKA | jq .'
```

Or using CLI:
```bash
# Check status periodically
while true; do
  pnpm run scrape status KAFKA
  sleep 10
done
```

### 9. Complete Test Sequence

Run this complete test to verify all features:

```bash
#!/bin/bash
echo "=== Starting Complete Test Sequence ==="

echo "1. Testing initial scrape..."
pnpm run scrape scrape KAFKA &
SCRAPE_PID=$!
sleep 30

echo "2. Testing interruption (killing process)..."
kill -INT $SCRAPE_PID
sleep 5

echo "3. Checking checkpoint was saved..."
cat checkpoints/kafka_checkpoint.json | jq '.processedCount'

echo "4. Testing resume..."
pnpm run scrape scrape KAFKA &
SCRAPE_PID=$!
sleep 30

echo "5. Checking logs for retries..."
grep -c "retry\|Retry" logs/combined.log

echo "6. Checking for rate limiting..."
grep -c "Rate limiting" logs/combined.log

echo "7. Checking output format..."
head -n 1 output/kafka_llm_dataset.jsonl | jq '.metadata,.content,.derived_tasks | keys'

echo "8. Killing test scraper..."
kill -INT $SCRAPE_PID

echo "=== Test Complete ==="
```

### 10. Validate Data Quality

**Check for issues in output:**
```bash
# Count records
wc -l output/kafka_llm_dataset.jsonl

# Validate JSON format (should have no errors)
jq empty output/kafka_llm_dataset.jsonl

# Check for required fields
jq -r 'select(.metadata.issueKey == null) | "Missing issueKey"' output/kafka_llm_dataset.jsonl

# Check derived tasks count (should be 3-5 tasks per issue)
jq '.derived_tasks | length' output/kafka_llm_dataset.jsonl | sort | uniq -c

# Check for empty descriptions
jq -r 'select(.content.description == "") | .metadata.issueKey' output/kafka_llm_dataset.jsonl
```
