# Testing & Verification Guide

This guide explains how to verify that all the fault-tolerance, error handling, and data quality features are working correctly.

## Table of Contents
1. [Output Format Verification](#output-format-verification)
2. [Error Handling Tests](#error-handling-tests)
3. [Rate Limiting Tests](#rate-limiting-tests)
4. [Checkpoint/Resume Tests](#checkpointresume-tests)
5. [Data Quality Tests](#data-quality-tests)
6. [Performance Tests](#performance-tests)

---

## Output Format Verification

### Understanding the JSON Structure

The output format follows this exact structure (see `example_output.json`):

```javascript
{
  metadata: {
    issueKey: "KAFKA-12345",      // Unique issue identifier
    project: "KAFKA",              // Project key
    issueType: "Bug",              // Bug, Feature, Task, etc.
    status: "Resolved",            // Open, In Progress, Resolved, etc.
    priority: "Major",             // Blocker, Critical, Major, Minor, Trivial
    reporter: "John Doe",          // Who reported it
    assignee: "Jane Smith",        // Who's working on it
    created: "2025-01-01T10:00:00.000Z",
    labels: ["performance", "bug"],
    components: ["core", "streams"]
    // ... more metadata fields
  },
  content: {
    description: "Plain text issue description...",
    comments: [
      {
        id: "123",
        author: "John Doe",
        body: "Plain text comment...",
        created: "2025-01-02T10:00:00.000Z"
      }
    ]
  },
  derived_tasks: [
    {
      task_type: "summarization",
      instruction: "Summarize the following Jira issue:",
      input: "...",
      context: {...}
    },
    // 4-5 more task types
  ],
  raw_url: "https://issues.apache.org/jira/browse/KAFKA-12345",
  scraped_at: "2025-11-02T12:00:00.000Z"
}
```

### Quick Verification Commands

```bash
# 1. Check if output exists
ls -lh output/

# 2. View formatted first record
head -n 1 output/kafka_llm_dataset.jsonl | jq '.'

# 3. Verify all required fields exist
head -n 1 output/kafka_llm_dataset.jsonl | jq 'keys'
# Should show: ["metadata", "content", "derived_tasks", "raw_url", "scraped_at"]

# 4. Check metadata fields
head -n 1 output/kafka_llm_dataset.jsonl | jq '.metadata | keys'

# 5. Count derived tasks per record
head -n 10 output/kafka_llm_dataset.jsonl | jq '.derived_tasks | length'

# 6. Verify task types
head -n 1 output/kafka_llm_dataset.jsonl | jq '.derived_tasks[].task_type'
```

---

## Error Handling Tests

### Test 1: Network Failures & Retries

**What it tests**: Automatic retry with exponential backoff

**Setup**:
```bash
# Start scraping in background
pnpm run scrape scrape KAFKA > /dev/null 2>&1 &

# Monitor retry behavior
tail -f logs/combined.log | grep -E "retry|Retry|attempt"
```

**What to look for**:
```
✓ [warn]: Attempt 1 failed, retrying in 2000ms...
✓ [warn]: Retry attempt 2, waiting 4000ms
✓ [warn]: Retry attempt 3, waiting 8000ms
✓ [warn]: Retrying request to /search?jql=...
```

**Verify exponential backoff**:
```bash
# Extract retry timings
grep "retrying in\|waiting" logs/combined.log | grep -oE "[0-9]+ms"
# Should see: 2000ms, 4000ms, 8000ms, 16000ms, etc.
```

### Test 2: HTTP 429 Rate Limiting

**What it tests**: Handles rate limit responses with proper delays

**Monitor**:
```bash
# Watch for rate limit events
tail -f logs/combined.log | grep -E "429|Rate limit|rate limited"
```

**Expected behavior**:
```
✓ [warn]: Retrying due to status 429
✓ [warn]: Rate limited (429), waiting 60000ms before retry
✓ [info]: Respecting Retry-After header: 30 seconds
```

**Verify retry-after header handling**:
```bash
grep "Retry-After\|retry-after" logs/combined.log
```

### Test 3: 5xx Server Errors

**What it tests**: Handles temporary server failures

**Monitor**:
```bash
# Watch for server errors
tail -f logs/error.log | grep -E "5[0-9][0-9]|server error"
```

**Expected behavior**:
```
✓ [error]: API Error: /issue/KAFKA-123 {"status":502,"message":"Bad Gateway"}
✓ [warn]: Retrying due to status 503
✓ [warn]: Server error detected, applying backoff strategy
```

**Count error occurrences**:
```bash
# Count 5xx errors
grep -c "status\":5[0-9][0-9]" logs/error.log

# See error distribution
grep "status\":[0-9]" logs/error.log | grep -oE "status\":[0-9]+" | sort | uniq -c
```

### Test 4: Timeout Handling

**What it tests**: 30-second timeout with proper error handling

**Check timeout configuration**:
```bash
# View timeout errors
grep -i "timeout\|ETIMEDOUT\|ECONNABORTED" logs/error.log

# Count timeout occurrences
grep -c "timeout" logs/error.log
```

**Expected behavior**:
```
✓ [error]: Request timeout after 30000ms
✓ [warn]: Timeout occurred, retrying with backoff
```

### Test 5: Empty or Malformed Data

**What it tests**: Handles missing fields, null values, invalid data

**Check sanitization**:
```bash
# View transformation errors
grep "Error transforming issue" logs/error.log

# Count successfully transformed vs errors
grep -c "Error transforming" logs/error.log
grep -c "Processing batch" logs/combined.log
```

**Verify data quality**:
```bash
# Check for issues with empty descriptions
jq -r 'select(.content.description == "") | .metadata.issueKey' output/kafka_llm_dataset.jsonl

# Find records with no comments
jq -r 'select(.content.comments | length == 0) | .metadata.issueKey' output/kafka_llm_dataset.jsonl

# Check for null values that weren't handled
jq 'select(.metadata.assignee == null) | .metadata.issueKey' output/kafka_llm_dataset.jsonl | head
```

**Test HTML to text conversion**:
```bash
# Should NOT find HTML tags in output
grep -E "<[a-z]+>" output/kafka_llm_dataset.jsonl | wc -l
# Result should be 0

# Check for HTML entities (should be converted)
grep "&lt;\|&gt;\|&amp;" output/kafka_llm_dataset.jsonl | wc -l
# Result should be 0
```

---

## Rate Limiting Tests

### Test 1: Verify Rate Limiting Active

**Check delay between requests**:
```bash
# Monitor rate limiting messages
tail -f logs/combined.log | grep "Rate limiting"
```

**Expected output**:
```
✓ [debug]: Rate limiting: waiting 1000ms
✓ [debug]: Rate limiting: waiting 1000ms
✓ [debug]: Rate limiting: waiting 1000ms
```

### Test 2: Measure Actual Request Rate

**Count requests over time**:
```bash
# Extract timestamps of API calls
grep "API Success" logs/combined.log | head -100 | awk '{print $1, $2}'

# Count requests in last minute of logs
grep "API Success" logs/combined.log | tail -60 | wc -l
# Should be ~60 or less based on configuration
```

### Test 3: Adjust Rate Limits

**Test with slower rate**:
```bash
# 1. Stop current scraping
# 2. Edit .env
echo "REQUEST_DELAY_MS=3000" >> .env

# 3. Restart and verify new timing
pnpm run scrape scrape KAFKA &
tail -f logs/combined.log | grep "Rate limiting: waiting"
# Should now show "waiting 3000ms"
```

---

## Checkpoint/Resume Tests

### Test 1: Checkpoint Creation

**Verify checkpoints are being saved**:
```bash
# Start scraping
pnpm run scrape scrape KAFKA &
sleep 30

# Check checkpoint exists and is updating
watch -n 2 'cat checkpoints/kafka_checkpoint.json | jq "."'
```

**Expected checkpoint**:
```json
{
  "projectKey": "KAFKA",
  "lastIssueKey": "KAFKA-1234",
  "lastIssueId": "12345",
  "processedCount": 150,
  "totalCount": 15000,
  "status": "in-progress",
  "lastUpdated": "2025-11-02T12:30:00.000Z",
  "startedAt": "2025-11-02T12:00:00.000Z"
}
```

### Test 2: Resume After Interruption

**Full test sequence**:
```bash
# 1. Start scraping
echo "Starting initial scrape..."
pnpm run scrape scrape KAFKA &
SCRAPE_PID=$!

# 2. Let it run for a bit
echo "Running for 60 seconds..."
sleep 60

# 3. Check progress
PROGRESS_BEFORE=$(cat checkpoints/kafka_checkpoint.json | jq -r '.processedCount')
echo "Processed so far: $PROGRESS_BEFORE"

# 4. Interrupt
echo "Interrupting..."
kill -INT $SCRAPE_PID
sleep 5

# 5. Verify checkpoint saved
echo "Checkpoint after interruption:"
cat checkpoints/kafka_checkpoint.json | jq '.'

# 6. Resume
echo "Resuming scrape..."
pnpm run scrape scrape KAFKA &
sleep 30

# 7. Verify it continued from checkpoint
PROGRESS_AFTER=$(cat checkpoints/kafka_checkpoint.json | jq -r '.processedCount')
echo "Progress after resume: $PROGRESS_AFTER"

# Verify it increased
if [ "$PROGRESS_AFTER" -gt "$PROGRESS_BEFORE" ]; then
  echo "✓ Resume working correctly!"
else
  echo "✗ Resume may not be working"
fi
```

**Check logs for resume**:
```bash
# Should see this in logs
grep "Loaded checkpoint for KAFKA" logs/combined.log | tail -1
```

### Test 3: Start Fresh (No Resume)

**Test starting from scratch**:
```bash
# Delete checkpoint
rm checkpoints/kafka_checkpoint.json

# Start scraping
pnpm run scrape scrape KAFKA &

# Verify it starts from beginning
grep "Starting fresh scrape" logs/combined.log | tail -1
grep "startAt\":0" logs/combined.log | head -1
```

---

## Pagination Tests

### Test 1: Verify Pagination Working

**Monitor pagination progress**:
```bash
# Watch pagination in real-time
tail -f logs/combined.log | grep "Fetching issues"
```

**Expected output**:
```
✓ [info]: Fetching issues for KAFKA {"startAt":0,"batchSize":50}
✓ [info]: Fetching issues for KAFKA {"startAt":50,"batchSize":50}
✓ [info]: Fetching issues for KAFKA {"startAt":100,"batchSize":50}
✓ [info]: Fetching issues for KAFKA {"startAt":150,"batchSize":50}
```

### Test 2: Verify Complete Pagination

**Check total fetched**:
```bash
# Get total issues count
grep "Total issues for KAFKA:" logs/combined.log | tail -1

# Count batches processed
grep "Processing batch for KAFKA" logs/combined.log | wc -l

# Calculate: (total_issues / batch_size) should equal batches processed
```

### Test 3: Test Different Batch Sizes

**Via API**:
```bash
curl -X POST http://localhost:3000/api/scrape/start/KAFKA \
  -H "Content-Type: application/json" \
  -d '{"batchSize": 100}'

# Verify in logs
tail -f logs/combined.log | grep "batchSize"
# Should show "batchSize":100
```

---

## Data Quality Tests

### Test 1: Validate JSON Format

**Check all records are valid JSON**:
```bash
# Should complete with no errors
jq empty output/kafka_llm_dataset.jsonl
echo "Exit code: $?"  # Should be 0
```

### Test 2: Check Required Fields

**Verify all records have required fields**:
```bash
# Check for missing issueKey
jq -r 'select(.metadata.issueKey == null or .metadata.issueKey == "") | "Missing issueKey at line " + (input_line_number | tostring)' output/kafka_llm_dataset.jsonl

# Check for missing descriptions (allowed but good to know)
jq -r 'select(.content.description == "") | .metadata.issueKey' output/kafka_llm_dataset.jsonl | wc -l

# Check for missing derived_tasks
jq -r 'select(.derived_tasks | length == 0) | .metadata.issueKey' output/kafka_llm_dataset.jsonl
```

### Test 3: Verify Data Sanitization

**Check no control characters**:
```bash
# Check for null bytes
grep -a $'\x00' output/kafka_llm_dataset.jsonl | wc -l
# Should be 0

# Check for other control characters
grep -P '[\x00-\x08\x0B\x0C\x0E-\x1F]' output/kafka_llm_dataset.jsonl | wc -l
# Should be 0
```

### Test 4: Statistical Analysis

**Analyze dataset**:
```bash
# Total records
wc -l output/kafka_llm_dataset.jsonl

# Issues by type
jq -r '.metadata.issueType' output/kafka_llm_dataset.jsonl | sort | uniq -c | sort -rn

# Issues by status
jq -r '.metadata.status' output/kafka_llm_dataset.jsonl | sort | uniq -c | sort -rn

# Issues by priority
jq -r '.metadata.priority' output/kafka_llm_dataset.jsonl | sort | uniq -c | sort -rn

# Average comments per issue
jq '.content.comments | length' output/kafka_llm_dataset.jsonl | awk '{sum+=$1} END {print "Average:", sum/NR}'

# Derived tasks count distribution
jq '.derived_tasks | length' output/kafka_llm_dataset.jsonl | sort | uniq -c
```

---

## Performance Tests

### Test 1: Monitor Scraping Speed

**Calculate issues per minute**:
```bash
# Get start time
START_TIME=$(grep "Starting scrape for project: KAFKA" logs/combined.log | tail -1 | awk '{print $1, $2}')

# Current processed count
CURRENT=$(cat checkpoints/kafka_checkpoint.json | jq -r '.processedCount')

# Calculate rate
echo "Processing rate: ~$((CURRENT / 5)) issues per minute"
# (Adjust denominator based on actual running time)
```

### Test 2: Memory Usage

**Monitor memory during scraping**:
```bash
# Start scraping
pnpm run scrape scrape KAFKA &
SCRAPE_PID=$!

# Monitor memory usage
while kill -0 $SCRAPE_PID 2>/dev/null; do
  ps -p $SCRAPE_PID -o rss,vsz,comm | tail -1
  sleep 10
done
```

### Test 3: Disk Usage

**Monitor output file growth**:
```bash
# Watch file size
watch -n 5 'ls -lh output/kafka_llm_dataset.jsonl'

# Calculate average size per record
FILE_SIZE=$(stat -f%z output/kafka_llm_dataset.jsonl 2>/dev/null || stat -c%s output/kafka_llm_dataset.jsonl)
RECORD_COUNT=$(wc -l < output/kafka_llm_dataset.jsonl)
AVG_SIZE=$((FILE_SIZE / RECORD_COUNT))
echo "Average record size: $AVG_SIZE bytes"
```

---

## Automated Test Script

Save as `test_scraper.sh`:

```bash
#!/bin/bash

echo "=========================================="
echo "Jira Scraper - Automated Test Suite"
echo "=========================================="
echo ""

# Test 1: Check configuration
echo "Test 1: Configuration..."
if [ -f ".env" ]; then
  echo "✓ .env file exists"
  grep "JIRA_PROJECTS" .env && echo "✓ Projects configured"
else
  echo "✗ .env file missing"
  exit 1
fi

# Test 2: Start scraping
echo ""
echo "Test 2: Starting scrape..."
timeout 60 pnpm run scrape scrape KAFKA &
SCRAPE_PID=$!
sleep 30
kill -INT $SCRAPE_PID 2>/dev/null

# Test 3: Check checkpoint
echo ""
echo "Test 3: Checkpoint..."
if [ -f "checkpoints/kafka_checkpoint.json" ]; then
  echo "✓ Checkpoint created"
  cat checkpoints/kafka_checkpoint.json | jq '.'
else
  echo "✗ Checkpoint not created"
fi

# Test 4: Check output
echo ""
echo "Test 4: Output format..."
if [ -f "output/kafka_llm_dataset.jsonl" ]; then
  echo "✓ Output file created"
  head -n 1 output/kafka_llm_dataset.jsonl | jq empty && echo "✓ Valid JSON"
  head -n 1 output/kafka_llm_dataset.jsonl | jq 'keys' | grep -q "metadata" && echo "✓ Has metadata"
  head -n 1 output/kafka_llm_dataset.jsonl | jq 'keys' | grep -q "derived_tasks" && echo "✓ Has derived_tasks"
else
  echo "✗ Output file not created"
fi

# Test 5: Check logs
echo ""
echo "Test 5: Logs..."
grep -q "Rate limiting" logs/combined.log && echo "✓ Rate limiting active"
grep -q "Processing batch" logs/combined.log && echo "✓ Batch processing working"

echo ""
echo "=========================================="
echo "Test suite complete!"
echo "=========================================="
```

Run it:
```bash
chmod +x test_scraper.sh
./test_scraper.sh
```

---

## Troubleshooting Test Failures

### If retries aren't working:
- Check `MAX_RETRIES` in `.env`
- Verify `axios-retry` is installed: `pnpm list axios-retry`

### If rate limiting isn't working:
- Check `REQUEST_DELAY_MS` in `.env`
- Verify logs show "Rate limiting" messages

### If checkpoints aren't saving:
- Check `checkpoints/` directory exists and is writable
- Verify no errors in logs: `grep "checkpoint" logs/error.log`

### If resume isn't working:
- Verify checkpoint file format with `jq`
- Check "Loaded checkpoint" message in logs
- Ensure `resume: true` is passed (default)

---