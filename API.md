# API Documentation

## Base URL
```
http://localhost:3000
```

## Endpoints

### 1. Root Information

Get information about the API and available endpoints.

**Endpoint:** `GET /`

**Response:**
```json
{
  "name": "Jira Scraper for LLM Training",
  "version": "1.0.0",
  "endpoints": {
    "health": "GET /api/scrape/health",
    "status": "GET /api/scrape/status",
    "projectStatus": "GET /api/scrape/status/:projectKey",
    "startAll": "POST /api/scrape/start",
    "startProject": "POST /api/scrape/start/:projectKey"
  },
  "projects": ["KAFKA", "SPARK", "HADOOP"]
}
```

**Example:**
```bash
curl http://localhost:3000/
```

---

### 2. Health Check

Check if the API is running and healthy.

**Endpoint:** `GET /api/scrape/health`

**Response:**
```json
{
  "success": true,
  "status": "healthy",
  "timestamp": "2025-11-01T12:00:00.000Z"
}
```

**Example:**
```bash
curl http://localhost:3000/api/scrape/health
```

---

### 3. Get All Projects Status

Get real-time status of all scraping operations.

**Endpoint:** `GET /api/scrape/status`

**Response:**
```json
{
  "success": true,
  "data": {
    "KAFKA": {
      "status": "running",
      "stats": {
        "projectKey": "KAFKA",
        "startTime": 1698844800000,
        "processedCount": 150,
        "errorCount": 2,
        "totalIssues": 1000
      },
      "startedAt": "2025-11-01T12:00:00.000Z",
      "lastUpdate": "2025-11-01T12:05:00.000Z"
    },
    "SPARK": {
      "status": "completed",
      "stats": {
        "projectKey": "SPARK",
        "startTime": 1698844800000,
        "processedCount": 2500,
        "errorCount": 5,
        "totalIssues": 2500
      },
      "startedAt": "2025-11-01T10:00:00.000Z",
      "completedAt": "2025-11-01T12:00:00.000Z",
      "duration": 120
    }
  }
}
```

**Status Values:**
- `not-started`: Scraping hasn't begun
- `running`: Currently scraping
- `completed`: Successfully finished
- `failed`: Encountered fatal error

**Example:**
```bash
curl http://localhost:3000/api/scrape/status
```

---

### 4. Get Project Status

Get detailed status for a specific project including checkpoint information.

**Endpoint:** `GET /api/scrape/status/:projectKey`

**Parameters:**
- `projectKey` (path): Project key (e.g., KAFKA, SPARK)

**Response:**
```json
{
  "success": true,
  "data": {
    "realtime": {
      "status": "running",
      "stats": {
        "projectKey": "KAFKA",
        "startTime": 1698844800000,
        "processedCount": 150,
        "errorCount": 2,
        "totalIssues": 1000
      },
      "startedAt": "2025-11-01T12:00:00.000Z",
      "lastUpdate": "2025-11-01T12:05:00.000Z"
    },
    "checkpoint": {
      "projectKey": "KAFKA",
      "lastIssueKey": "KAFKA-12345",
      "lastIssueId": "12345",
      "processedCount": 150,
      "totalCount": 1000,
      "status": "in-progress",
      "lastUpdated": "2025-11-01T12:05:00.000Z"
    }
  }
}
```

**Example:**
```bash
curl http://localhost:3000/api/scrape/status/KAFKA
```

---

### 5. Start Scraping All Projects

Start scraping all configured projects. The operation runs in the background.

**Endpoint:** `POST /api/scrape/start`

**Request Body:**
```json
{
  "resume": true,
  "batchSize": 50
}
```

**Parameters:**
- `resume` (boolean, optional): Resume from last checkpoint. Default: `true`
- `batchSize` (integer, optional): Number of issues per batch. Default: `50`

**Response:**
```json
{
  "success": true,
  "message": "Scraping started for all projects",
  "projects": ["KAFKA", "SPARK", "HADOOP"]
}
```

**Examples:**

Start with default settings:
```bash
curl -X POST http://localhost:3000/api/scrape/start \
  -H "Content-Type: application/json"
```

Start fresh (ignore checkpoints):
```bash
curl -X POST http://localhost:3000/api/scrape/start \
  -H "Content-Type: application/json" \
  -d '{"resume": false}'
```

Use larger batch size:
```bash
curl -X POST http://localhost:3000/api/scrape/start \
  -H "Content-Type: application/json" \
  -d '{"batchSize": 100}'
```

---

### 6. Start Scraping Specific Project

Start scraping a specific project. The operation runs in the background.

**Endpoint:** `POST /api/scrape/start/:projectKey`

**Parameters:**
- `projectKey` (path): Project key (e.g., KAFKA, SPARK)

**Request Body:**
```json
{
  "resume": true,
  "batchSize": 50
}
```

**Parameters:**
- `resume` (boolean, optional): Resume from last checkpoint. Default: `true`
- `batchSize` (integer, optional): Number of issues per batch. Default: `50`

**Response:**
```json
{
  "success": true,
  "message": "Scraping started for project KAFKA",
  "projectKey": "KAFKA"
}
```

**Examples:**

Start scraping KAFKA:
```bash
curl -X POST http://localhost:3000/api/scrape/start/KAFKA \
  -H "Content-Type: application/json"
```

Start scraping SPARK with custom settings:
```bash
curl -X POST http://localhost:3000/api/scrape/start/SPARK \
  -H "Content-Type: application/json" \
  -d '{"resume": true, "batchSize": 75}'
```

---

## Error Responses

All endpoints may return error responses in the following format:

**Response:**
```json
{
  "success": false,
  "error": "Error message describing what went wrong"
}
```

**HTTP Status Codes:**
- `200` - Success
- `404` - Endpoint not found
- `500` - Internal server error

**Example Error:**
```json
{
  "success": false,
  "error": "Failed to connect to Jira API"
}
```

---

## Usage Patterns

### Pattern 1: Monitor Long-Running Scrape

```bash
# Start scraping
curl -X POST http://localhost:3000/api/scrape/start/KAFKA

# Check status periodically
while true; do
  curl http://localhost:3000/api/scrape/status/KAFKA
  sleep 30
done
```

### Pattern 2: Scrape Multiple Projects Sequentially

```bash
# The API already does this, but you can trigger them individually
for project in KAFKA SPARK HADOOP; do
  curl -X POST http://localhost:3000/api/scrape/start/$project
  
  # Wait for completion
  while true; do
    STATUS=$(curl -s http://localhost:3000/api/scrape/status/$project | jq -r '.data.realtime.status')
    if [ "$STATUS" = "completed" ] || [ "$STATUS" = "failed" ]; then
      break
    fi
    sleep 60
  done
done
```

### Pattern 3: Resume After Interruption

```bash
# If scraping was interrupted, simply restart
curl -X POST http://localhost:3000/api/scrape/start/KAFKA \
  -H "Content-Type: application/json" \
  -d '{"resume": true}'
```

### Pattern 4: Fresh Start

```bash
# Start from beginning (ignore checkpoints)
curl -X POST http://localhost:3000/api/scrape/start/KAFKA \
  -H "Content-Type: application/json" \
  -d '{"resume": false}'
```

---

## Rate Limiting

The API implements internal rate limiting for Jira API calls:
- Default: 60 requests per minute
- Configurable via `REQUEST_DELAY_MS` in `.env`
- Automatic retry on 429 responses

---

## WebSocket Support (Future)

*Not currently implemented, but planned for real-time updates:*

```javascript
// Future feature
const ws = new WebSocket('ws://localhost:3000/api/scrape/ws');

ws.on('message', (data) => {
  const update = JSON.parse(data);
  console.log(`Progress: ${update.processedCount}/${update.totalCount}`);
});
```

---

## Integration Examples

### JavaScript/Node.js

```javascript
import axios from 'axios';

const API_BASE = 'http://localhost:3000';

// Start scraping
async function startScraping(projectKey) {
  const response = await axios.post(
    `${API_BASE}/api/scrape/start/${projectKey}`,
    { resume: true, batchSize: 50 }
  );
  return response.data;
}

// Monitor progress
async function getProgress(projectKey) {
  const response = await axios.get(
    `${API_BASE}/api/scrape/status/${projectKey}`
  );
  return response.data;
}

// Usage
await startScraping('KAFKA');

setInterval(async () => {
  const status = await getProgress('KAFKA');
  console.log('Progress:', status.data.checkpoint.processedCount);
}, 10000);
```

### Python

```python
import requests
import time

API_BASE = 'http://localhost:3000'

def start_scraping(project_key):
    response = requests.post(
        f'{API_BASE}/api/scrape/start/{project_key}',
        json={'resume': True, 'batchSize': 50}
    )
    return response.json()

def get_progress(project_key):
    response = requests.get(
        f'{API_BASE}/api/scrape/status/{project_key}'
    )
    return response.json()

# Usage
start_scraping('KAFKA')

while True:
    status = get_progress('KAFKA')
    checkpoint = status['data']['checkpoint']
    print(f"Progress: {checkpoint['processedCount']}/{checkpoint['totalCount']}")
    
    if status['data']['realtime']['status'] == 'completed':
        break
    
    time.sleep(10)
```

### Shell Script

```bash
#!/bin/bash

API_BASE="http://localhost:3000"
PROJECT="KAFKA"

# Start scraping
curl -X POST "$API_BASE/api/scrape/start/$PROJECT" \
  -H "Content-Type: application/json" \
  -d '{"resume": true}'

# Monitor progress
while true; do
  STATUS=$(curl -s "$API_BASE/api/scrape/status/$PROJECT" | jq -r '.data.realtime.status')
  PROCESSED=$(curl -s "$API_BASE/api/scrape/status/$PROJECT" | jq -r '.data.checkpoint.processedCount')
  TOTAL=$(curl -s "$API_BASE/api/scrape/status/$PROJECT" | jq -r '.data.checkpoint.totalCount')
  
  echo "Status: $STATUS | Progress: $PROCESSED/$TOTAL"
  
  if [ "$STATUS" = "completed" ] || [ "$STATUS" = "failed" ]; then
    break
  fi
  
  sleep 30
done
```

---

## Best Practices

1. **Always check health before starting**: Ensure the service is ready
2. **Use resume=true by default**: Leverage checkpoints for reliability
3. **Monitor status periodically**: Don't poll too frequently (30-60 seconds is good)
4. **Handle errors gracefully**: Check `success` field in responses
5. **Use appropriate batch sizes**: Larger batches = faster but more memory
6. **Let background jobs complete**: Don't restart while scraping is in progress

---

## Troubleshooting

### API Not Responding
```bash
# Check if server is running
curl http://localhost:3000/api/scrape/health
```

### Scraping Stuck
```bash
# Check detailed status
curl http://localhost:3000/api/scrape/status/KAFKA | jq

# Check logs
tail -f logs/combined.log
```

### High Error Rate
```bash
# Check error logs
tail -f logs/error.log

# Reduce batch size
curl -X POST http://localhost:3000/api/scrape/start/KAFKA \
  -d '{"batchSize": 25}'
```
