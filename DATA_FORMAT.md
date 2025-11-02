# Data Format & Verification Reference

## Complete JSON Output Structure

### Overview

The scraper outputs data in **JSONL** (JSON Lines) format where each line is a complete, valid JSON object. This format is ideal for:
- Large datasets (streaming-friendly)
- LLM training pipelines
- Easy append operations
- Line-by-line processing

### Full Structure Example

```json
{
  "metadata": {
    "issueKey": "KAFKA-12345",
    "issueId": "12345",
    "project": "KAFKA",
    "projectName": "Kafka",
    "issueType": "Bug",
    "status": "Resolved",
    "priority": "Major",
    "resolution": "Fixed",
    "reporter": "John Doe",
    "assignee": "Jane Smith",
    "created": "2025-01-01T10:00:00.000Z",
    "updated": "2025-01-15T14:30:00.000Z",
    "resolved": "2025-01-15T14:30:00.000Z",
    "labels": ["performance", "bug"],
    "components": ["core", "streams"],
    "versions": ["3.0.0"],
    "fixVersions": ["3.1.0"]
  },
  "content": {
    "description": "Plain text description of the issue...",
    "comments": [
      {
        "id": "123",
        "author": "John Doe",
        "body": "Plain text comment...",
        "created": "2025-01-02T10:00:00.000Z",
        "updated": "2025-01-02T10:00:00.000Z"
      }
    ]
  },
  "derived_tasks": [
    {
      "task_type": "summarization",
      "instruction": "Summarize the following Jira issue:",
      "input": "Title: KAFKA-12345\nDescription: ...",
      "context": {
        "issueType": "Bug",
        "status": "Resolved",
        "priority": "Major"
      }
    },
    {
      "task_type": "classification",
      "instruction": "Classify the type and priority of this issue:",
      "input": "Description text...",
      "output": {
        "type": "Bug",
        "priority": "Major",
        "labels": ["performance", "bug"]
      }
    },
    {
      "task_type": "question_answering",
      "instruction": "Based on the issue discussion, answer questions about the problem:",
      "context": "Description...",
      "discussion": "Author1: Comment1...\n\nAuthor2: Comment2..."
    },
    {
      "task_type": "status_prediction",
      "instruction": "Predict the resolution status based on the issue description:",
      "input": "Description...",
      "output": {
        "status": "Resolved",
        "resolution": "Fixed"
      }
    },
    {
      "task_type": "component_identification",
      "instruction": "Identify the components affected by this issue:",
      "input": "Description...",
      "output": ["core", "streams"]
    }
  ],
  "raw_url": "https://issues.apache.org/jira/browse/KAFKA-12345",
  "scraped_at": "2025-11-02T12:00:00.000Z"
}
```

## Field Descriptions

### Metadata Section

| Field | Type | Description | Can be null? |
|-------|------|-------------|--------------|
| `issueKey` | string | Unique Jira issue identifier (e.g., "KAFKA-12345") | No |
| `issueId` | string | Internal Jira ID | No |
| `project` | string | Project key (e.g., "KAFKA") | No |
| `projectName` | string | Full project name | Yes |
| `issueType` | string | Bug, Feature, Task, etc. | Yes |
| `status` | string | Open, In Progress, Resolved, Closed, etc. | Yes |
| `priority` | string | Blocker, Critical, Major, Minor, Trivial | Yes |
| `resolution` | string | Fixed, Won't Fix, Duplicate, etc. | Yes (null if unresolved) |
| `reporter` | string | Person who reported the issue | Yes |
| `assignee` | string | Person assigned to the issue | Yes (null if unassigned) |
| `created` | ISO 8601 | Issue creation timestamp | No |
| `updated` | ISO 8601 | Last update timestamp | No |
| `resolved` | ISO 8601 | Resolution timestamp | Yes |
| `labels` | string[] | User-defined labels | No (empty array if none) |
| `components` | string[] | Affected components | No (empty array if none) |
| `versions` | string[] | Affected versions | No (empty array if none) |
| `fixVersions` | string[] | Target fix versions | No (empty array if none) |

### Content Section

| Field | Type | Description | Can be null? |
|-------|------|-------------|--------------|
| `description` | string | Plain text issue description (HTML converted) | Yes (empty string) |
| `comments` | object[] | Array of comment objects | No (empty array if none) |
| `comments[].id` | string | Comment ID | No |
| `comments[].author` | string | Comment author | Yes |
| `comments[].body` | string | Plain text comment (HTML converted) | No |
| `comments[].created` | ISO 8601 | Comment creation time | No |
| `comments[].updated` | ISO 8601 | Comment last update time | No |

### Derived Tasks Section

Each issue generates 3-5 derived tasks depending on available data:

**1. Summarization Task** (always present if description exists)
```json
{
  "task_type": "summarization",
  "instruction": "Summarize the following Jira issue:",
  "input": "Title: ISSUE-KEY\nDescription: ...",
  "context": {
    "issueType": "Bug",
    "status": "Resolved",
    "priority": "Major"
  }
}
```

**2. Classification Task** (always present)
```json
{
  "task_type": "classification",
  "instruction": "Classify the type and priority of this issue:",
  "input": "Description text...",
  "output": {
    "type": "Bug",
    "priority": "Major",
    "labels": ["tag1", "tag2"]
  }
}
```

**3. Question Answering Task** (only if comments exist)
```json
{
  "task_type": "question_answering",
  "instruction": "Based on the issue discussion, answer questions about the problem:",
  "context": "Description...",
  "discussion": "Author1: Comment...\n\nAuthor2: Response..."
}
```

**4. Status Prediction Task** (always present)
```json
{
  "task_type": "status_prediction",
  "instruction": "Predict the resolution status based on the issue description:",
  "input": "Description...",
  "output": {
    "status": "Resolved",
    "resolution": "Fixed"
  }
}
```

**5. Component Identification Task** (only if components exist)
```json
{
  "task_type": "component_identification",
  "instruction": "Identify the components affected by this issue:",
  "input": "Description...",
  "output": ["component1", "component2"]
}
```

## Verification Commands

### Basic Verification

```bash
# Check file exists
ls -lh output/kafka_llm_dataset.jsonl

# Count total records
wc -l output/kafka_llm_dataset.jsonl

# View first record (formatted)
head -n 1 output/kafka_llm_dataset.jsonl | jq '.'

# View specific fields
head -n 1 output/kafka_llm_dataset.jsonl | jq '.metadata'
head -n 1 output/kafka_llm_dataset.jsonl | jq '.content'
head -n 1 output/kafka_llm_dataset.jsonl | jq '.derived_tasks'
```

### Structural Verification

```bash
# Verify all records are valid JSON
jq empty output/kafka_llm_dataset.jsonl
echo "Exit code: $?"  # Should be 0

# Check top-level keys
head -n 1 output/kafka_llm_dataset.jsonl | jq 'keys'
# Expected: ["content", "derived_tasks", "metadata", "raw_url", "scraped_at"]

# Check metadata keys
head -n 1 output/kafka_llm_dataset.jsonl | jq '.metadata | keys'

# Check task types present
head -n 10 output/kafka_llm_dataset.jsonl | jq -r '.derived_tasks[].task_type' | sort -u
```

### Data Quality Checks

```bash
# Find records with missing required fields
jq -r 'select(.metadata.issueKey == null) | "Missing issueKey"' output/kafka_llm_dataset.jsonl

# Find records with empty descriptions
jq -r 'select(.content.description == "") | .metadata.issueKey' output/kafka_llm_dataset.jsonl

# Check for HTML tags (should be 0)
grep -c "<[a-z]" output/kafka_llm_dataset.jsonl

# Check for HTML entities (should be 0)
grep -c "&lt;\|&gt;\|&amp;" output/kafka_llm_dataset.jsonl

# Count derived tasks per record
jq '.derived_tasks | length' output/kafka_llm_dataset.jsonl | sort | uniq -c
# Should show mostly 4 or 5
```

### Statistical Analysis

```bash
# Issues by type
jq -r '.metadata.issueType' output/kafka_llm_dataset.jsonl | sort | uniq -c | sort -rn

# Issues by status
jq -r '.metadata.status' output/kafka_llm_dataset.jsonl | sort | uniq -c | sort -rn

# Issues by priority
jq -r '.metadata.priority' output/kafka_llm_dataset.jsonl | sort | uniq -c | sort -rn

# Average comments per issue
jq '.content.comments | length' output/kafka_llm_dataset.jsonl | \
  awk '{sum+=$1; count++} END {print "Average:", sum/count, "comments per issue"}'

# Average description length
jq -r '.content.description | length' output/kafka_llm_dataset.jsonl | \
  awk '{sum+=$1; count++} END {print "Average:", sum/count, "characters"}'

# Distribution of derived task counts
echo "Task count distribution:"
jq '.derived_tasks | length' output/kafka_llm_dataset.jsonl | sort -n | uniq -c
```

### Content Sampling

```bash
# View random samples
shuf -n 1 output/kafka_llm_dataset.jsonl | jq '.'

# View issues with most comments
jq -c '{key: .metadata.issueKey, comments: (.content.comments | length)}' output/kafka_llm_dataset.jsonl | \
  sort -t: -k2 -rn | head -10

# View longest descriptions
jq -c '{key: .metadata.issueKey, length: (.content.description | length)}' output/kafka_llm_dataset.jsonl | \
  sort -t: -k2 -rn | head -10

# View specific issue by key
jq 'select(.metadata.issueKey == "KAFKA-12345")' output/kafka_llm_dataset.jsonl
```

## How to Check Features

### 1. Request Failures & Retries

**What to check**: Automatic retry with exponential backoff

```bash
# Monitor retries in real-time
tail -f logs/combined.log | grep -E "retry|Retry|attempt"

# Count retry attempts
grep -c "Retry attempt" logs/combined.log

# View retry pattern (should show increasing delays)
grep "retrying in\|waiting.*ms" logs/combined.log | grep -oE "[0-9]+ms"
# Expected: 2000ms, 4000ms, 8000ms, 16000ms...

# Check retry success rate
RETRIES=$(grep -c "Retry attempt" logs/combined.log)
SUCCESSES=$(grep -c "API Success" logs/combined.log)
echo "Retry rate: $RETRIES retries for $SUCCESSES successful requests"
```

### 2. HTTP 429 Rate Limiting

**What to check**: Respects rate limits, waits specified time

```bash
# Monitor 429 responses
tail -f logs/combined.log | grep -E "429|Rate limit"

# Count 429 occurrences
grep -c "status\":429\|Rate limited (429)" logs/combined.log

# Check Retry-After header handling
grep "Retry-After\|retry-after" logs/combined.log

# Verify wait time
grep "Rate limited (429)" logs/combined.log
# Should show: "waiting 60000ms" or time from Retry-After header
```

### 3. HTTP 5xx Server Errors

**What to check**: Handles temporary server failures

```bash
# Monitor server errors
tail -f logs/error.log | grep "5[0-9][0-9]"

# Count by status code
grep -oE "status\":[0-9]+" logs/error.log | grep "5[0-9][0-9]" | sort | uniq -c

# View retry behavior for 5xx
grep -A 2 "status\":5[0-9][0-9]" logs/combined.log | grep "Retry"
```

### 4. Timeouts

**What to check**: 30-second timeout with retry

```bash
# Find timeout errors
grep -i "timeout\|ETIMEDOUT" logs/error.log

# Count timeouts
grep -c "timeout" logs/error.log

# Check retry after timeout
grep -B 1 -A 1 "timeout" logs/combined.log | grep "Retry"
```

### 5. Empty or Malformed Data

**What to check**: Handles missing fields, sanitizes data

```bash
# Check transformation errors
grep "Error transforming issue" logs/error.log

# View transformation error rate
TRANSFORM_ERRORS=$(grep -c "Error transforming" logs/error.log)
TOTAL_PROCESSED=$(grep -c "Processing batch" logs/combined.log)
echo "Error rate: $TRANSFORM_ERRORS errors out of $TOTAL_PROCESSED batches"

# Check for data sanitization
grep "sanitize" logs/combined.log

# Verify no control characters in output
grep -P '[\x00-\x08\x0B\x0C\x0E-\x1F]' output/kafka_llm_dataset.jsonl | wc -l
# Should be 0
```

### 6. Pagination

**What to check**: Fetches all pages correctly

```bash
# Monitor pagination progress
tail -f logs/combined.log | grep "Fetching issues"

# Expected output:
# [info]: Fetching issues for KAFKA {"startAt":0,"batchSize":50}
# [info]: Fetching issues for KAFKA {"startAt":50,"batchSize":50}
# [info]: Fetching issues for KAFKA {"startAt":100,"batchSize":50}

# Verify total
grep "Total issues for KAFKA:" logs/combined.log

# Count batches
grep -c "Processing batch for KAFKA" logs/combined.log

# Calculate expected batches
# Expected = Total Issues / Batch Size
```

### 7. Rate Limits (Configuration)

**What to check**: Respects configured delay

```bash
# View current configuration
grep "REQUEST_DELAY_MS" .env

# Monitor rate limiting in action
tail -f logs/combined.log | grep "Rate limiting: waiting"

# Should show configured delay:
# [debug]: Rate limiting: waiting 1000ms

# Measure actual request rate (requests per minute)
grep "API Success" logs/combined.log | \
  awk '{print $1" "$2}' | \
  uniq -c | \
  tail -10
```

### 8. Resumable Scraping (Checkpoints)

**What to check**: Saves progress, resumes correctly

**Test Sequence:**

```bash
# Step 1: Start scraping
echo "Starting scrape..."
pnpm run scrape scrape KAFKA &
SCRAPE_PID=$!

# Step 2: Wait for progress
sleep 60

# Step 3: Check checkpoint
echo "Checking checkpoint..."
cat checkpoints/kafka_checkpoint.json | jq '.'

# Step 4: Record progress
BEFORE=$(cat checkpoints/kafka_checkpoint.json | jq -r '.processedCount')
echo "Processed before interruption: $BEFORE"

# Step 5: Interrupt
echo "Interrupting..."
kill -INT $SCRAPE_PID
sleep 5

# Step 6: Verify checkpoint persisted
cat checkpoints/kafka_checkpoint.json | jq '.status'
# Should be "in-progress"

# Step 7: Resume
echo "Resuming..."
pnpm run scrape scrape KAFKA &
sleep 60

# Step 8: Check progress increased
AFTER=$(cat checkpoints/kafka_checkpoint.json | jq -r '.processedCount')
echo "Processed after resume: $AFTER"

if [ "$AFTER" -gt "$BEFORE" ]; then
  echo "✓ Resume working!"
else
  echo "✗ Resume not working"
fi

# Step 9: Check logs confirm resume
grep "Loaded checkpoint for KAFKA" logs/combined.log | tail -1
```

**Checkpoint Structure:**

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

## Quick Verification Script

Save as `verify_output.sh`:

```bash
#!/bin/bash

FILE="output/kafka_llm_dataset.jsonl"

echo "=========================================="
echo "Output Verification Script"
echo "=========================================="
echo ""

# Check file exists
if [ ! -f "$FILE" ]; then
  echo "✗ Output file not found: $FILE"
  exit 1
fi

echo "✓ Output file exists: $FILE"
echo "  Size: $(du -h $FILE | cut -f1)"
echo "  Records: $(wc -l < $FILE)"
echo ""

# Validate JSON
echo "Checking JSON validity..."
if jq empty $FILE 2>/dev/null; then
  echo "✓ All records are valid JSON"
else
  echo "✗ JSON validation failed"
  exit 1
fi
echo ""

# Check structure
echo "Checking structure..."
KEYS=$(head -n 1 $FILE | jq -r 'keys | join(",")')
if [[ "$KEYS" == *"metadata"* ]] && [[ "$KEYS" == *"derived_tasks"* ]]; then
  echo "✓ Required fields present"
else
  echo "✗ Missing required fields"
  exit 1
fi
echo ""

# Check derived tasks
echo "Checking derived tasks..."
head -n 10 $FILE | jq '.derived_tasks | length' | sort | uniq -c
echo ""

# Check for HTML
HTML_COUNT=$(grep -c "<[a-z]" $FILE)
if [ "$HTML_COUNT" -eq 0 ]; then
  echo "✓ No HTML tags found (proper conversion)"
else
  echo "⚠ Found $HTML_COUNT HTML tags (check conversion)"
fi
echo ""

# Statistics
echo "Statistics:"
echo "  Total records: $(wc -l < $FILE)"
echo "  Average description length: $(jq -r '.content.description | length' $FILE | awk '{sum+=$1} END {print int(sum/NR)}')"
echo "  Issues with comments: $(jq -r 'select(.content.comments | length > 0) | .metadata.issueKey' $FILE | wc -l)"
echo ""

echo "=========================================="
echo "Verification Complete!"
echo "=========================================="
```

Run it:
```bash
chmod +x verify_output.sh
./verify_output.sh
```

---

**For complete testing procedures, see TESTING.md**
