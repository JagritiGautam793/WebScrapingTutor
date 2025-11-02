# 🚀 Jira Scraper for LLM Training - Project Overview

## What is this?

A **production-ready** web scraping and data transformation pipeline that:
1. Extracts issue data from Apache's public Jira
2. Transforms it into clean, structured JSONL format
3. Generates training tasks for Large Language Models (LLMs)

## Quick Start (2 minutes)

```bash
# 1. Install dependencies
pnpm install

# 2. Start scraping
pnpm run scrape scrape KAFKA

# 3. Check your data
ls -lh output/kafka_llm_dataset.jsonl
```

That's it! ✅

## What You Get

### Input
- Apache Jira projects (KAFKA, SPARK, HADOOP by default)
- ~70,000 public issues with full metadata

### Output
- Clean JSONL files ready for LLM training
- Each issue includes:
  - **Metadata**: Title, status, priority, reporter, labels, etc.
  - **Content**: Plain text descriptions and comments
  - **5 Training Tasks**: Summarization, classification, Q&A, status prediction, component identification

### Example Output Record

```json
{
  "metadata": {
    "issueKey": "KAFKA-12345",
    "status": "Resolved",
    "priority": "Major",
    "issueType": "Bug"
  },
  "content": {
    "description": "Consumer lag issue...",
    "comments": [...]
  },
  "derived_tasks": [
    {"task_type": "summarization", ...},
    {"task_type": "classification", ...},
    {"task_type": "question_answering", ...},
    {"task_type": "status_prediction", ...},
    {"task_type": "component_identification", ...}
  ]
}
```

## Key Features

### 🛡️ Fault-Tolerant
- ✅ Automatic retry with exponential backoff
- ✅ Handles HTTP 429 (rate limits) and 5xx (server errors)
- ✅ Resume from last successful state if interrupted
- ✅ Checkpoint system tracks progress

### ⚡ Efficient
- ✅ API-based (50-100x faster than HTML scraping)
- ✅ Batch processing (50 issues per request)
- ✅ Rate limiting to respect server limits
- ✅ Streaming JSONL output (handles unlimited data)

### 🎯 Robust
- ✅ Handles missing/malformed data
- ✅ Converts HTML to plain text
- ✅ Sanitizes control characters
- ✅ Comprehensive error logging

### 🔧 Flexible
- ✅ CLI tool for direct usage
- ✅ REST API for programmatic control
- ✅ Configurable via environment variables
- ✅ Works with any Apache Jira project

## File Structure

```
📁 scraper/
├── 📄 README.md              ← Start here (comprehensive guide)
├── 📄 QUICKSTART.md          ← Quick reference & testing
├── 📄 TESTING.md             ← Complete testing guide
├── 📄 DATA_FORMAT.md         ← Output format reference
├── 📄 SUMMARY.md             ← Project summary
├── 📄 example_output.json    ← Sample output
│
├── 📁 src/
│   ├── 📁 config/
│   │   └── config.js         ← Configuration
│   ├── 📁 services/
│   │   ├── jiraClient.js     ← API client (retry logic)
│   │   ├── jiraScraper.js    ← Main orchestrator
│   │   ├── checkpointManager.js ← Resume capability
│   │   └── dataTransformer.js   ← Data transformation
│   ├── 📁 routes/
│   │   └── scrapeRoutes.js   ← Express API routes
│   ├── 📁 utils/
│   │   ├── logger.js         ← Winston logging
│   │   └── helpers.js        ← Utilities
│   ├── index.js              ← Express server
│   └── cli.js                ← CLI tool
│
├── 📁 output/                ← Your scraped data (JSONL)
├── 📁 checkpoints/           ← Resume checkpoints
├── 📁 logs/                  ← Application logs
├── .env                      ← Your configuration
└── package.json
```

## Usage Methods

### Method 1: CLI (Recommended)

```bash
# Scrape all projects
pnpm run scrape scrape-all

# Scrape one project
pnpm run scrape scrape KAFKA

# Check status
pnpm run scrape status KAFKA
```

### Method 2: API Server

```bash
# Terminal 1: Start server
pnpm start

# Terminal 2: Trigger scraping
curl -X POST http://localhost:3000/api/scrape/start/KAFKA

# Check status
curl http://localhost:3000/api/scrape/status/KAFKA | jq '.'
```

## Configuration

Edit `.env` to customize:

```env
# Projects to scrape (comma-separated)
JIRA_PROJECTS=KAFKA,SPARK,HADOOP

# Rate limiting (requests per minute)
MAX_REQUESTS_PER_MINUTE=60
REQUEST_DELAY_MS=1000

# Retry configuration
MAX_RETRIES=5
RETRY_DELAY_MS=2000

# Server port
PORT=3000
```

## Verification & Testing

### Quick Check

```bash
# View first record
head -n 1 output/kafka_llm_dataset.jsonl | jq '.'

# Count records
wc -l output/kafka_llm_dataset.jsonl

# Validate JSON
jq empty output/kafka_llm_dataset.jsonl
```

### Test Features

```bash
# Test retry behavior
tail -f logs/combined.log | grep "retry"

# Test rate limiting
tail -f logs/combined.log | grep "Rate limiting"

# Test checkpoint/resume
pnpm run scrape scrape KAFKA
# Ctrl+C to interrupt
cat checkpoints/kafka_checkpoint.json | jq '.'
# Resume
pnpm run scrape scrape KAFKA
```

**See QUICKSTART.md and TESTING.md for detailed testing procedures.**

## How It Works

### 1. Data Extraction (Jira API)
```
Apache Jira → REST API → jiraClient.js
  ├── Pagination handling
  ├── Rate limiting
  └── Retry logic
```

### 2. Transformation (dataTransformer.js)
```
Raw Jira Data → Transform → JSONL
  ├── Extract metadata
  ├── Convert HTML to text
  ├── Generate derived tasks
  └── Sanitize data
```

### 3. Checkpoint System (checkpointManager.js)
```
Progress → Save to checkpoint.json
  ├── Last processed issue
  ├── Total count
  └── Resume capability
```

### 4. Output (JSONL)
```
Each line = One complete issue
  ├── metadata {...}
  ├── content {...}
  └── derived_tasks [...]
```

## Edge Cases Handled

| Issue | Solution |
|-------|----------|
| Network failure | Automatic retry with exponential backoff |
| Rate limit (429) | Respects Retry-After header, waits appropriately |
| Server error (5xx) | Retry with backoff strategy |
| Timeout | 30s timeout, automatic retry |
| Empty data | Default values, graceful handling |
| Malformed JSON | Error logging, continues with next record |
| HTML content | Converts to plain text |
| Interruption | Checkpoint system, resume from last state |
| Large datasets | Streaming JSONL, batch processing |

## Performance

| Project | Issues | Time (Est.) | Output Size |
|---------|--------|-------------|-------------|
| KAFKA   | ~15,000 | 5-6 hours | ~50-100 MB |
| SPARK   | ~25,000 | 8-10 hours | ~80-150 MB |
| HADOOP  | ~30,000 | 10-12 hours | ~100-200 MB |

*Times based on default settings: 50 issues/batch, 1s delay*

## Common Commands

```bash
# Start scraping
pnpm run scrape scrape KAFKA

# Check status
pnpm run scrape status KAFKA

# Monitor logs
tail -f logs/combined.log

# View errors
tail -f logs/error.log

# Check checkpoint
cat checkpoints/kafka_checkpoint.json | jq '.'

# Verify output
head -n 1 output/kafka_llm_dataset.jsonl | jq '.'

# Count records
wc -l output/kafka_llm_dataset.jsonl

# Validate all JSON
jq empty output/kafka_llm_dataset.jsonl

# Check derived tasks
jq '.derived_tasks[].task_type' output/kafka_llm_dataset.jsonl | sort | uniq
```

## Troubleshooting

### Rate Limited?
```bash
# Increase delay
echo "REQUEST_DELAY_MS=2000" >> .env
```

### Memory Issues?
```bash
# Reduce batch size via API
curl -X POST http://localhost:3000/api/scrape/start/KAFKA \
  -H "Content-Type: application/json" \
  -d '{"batchSize": 25}'
```

### Resume Not Working?
```bash
# Check checkpoint exists
cat checkpoints/kafka_checkpoint.json

# Check logs for resume message
grep "Loaded checkpoint" logs/combined.log
```

### Errors in Output?
```bash
# View transformation errors
grep "Error transforming" logs/error.log

# Check data quality
jq empty output/kafka_llm_dataset.jsonl
```

## Documentation

| Document | Purpose |
|----------|---------|
| **README.md** | Comprehensive guide (setup, architecture, features) |
| **QUICKSTART.md** | Quick reference + verification commands |
| **TESTING.md** | Complete testing guide for all features |
| **DATA_FORMAT.md** | Output format reference + verification |
| **SUMMARY.md** | Project summary + deliverables checklist |
| **example_output.json** | Sample output record |

## API Endpoints

```bash
# Health check
GET /api/scrape/health

# Get status (all projects)
GET /api/scrape/status

# Get status (specific project)
GET /api/scrape/status/:projectKey

# Start scraping (all projects)
POST /api/scrape/start

# Start scraping (specific project)
POST /api/scrape/start/:projectKey
```

## Why This Approach?

### API vs HTML Scraping

**HTML Scraping**:
- ❌ Fragile (breaks with UI changes)
- ❌ Slow (must render pages)
- ❌ Complex (DOM parsing)
- ❌ Incomplete data

**API Scraping** (this project):
- ✅ Reliable (structured JSON)
- ✅ Fast (direct access)
- ✅ Simple (native format)
- ✅ Complete data

### Benefits

1. **For Users**: Works out of box, zero config needed
2. **For Developers**: Clean code, well documented, maintainable
3. **For LLM Training**: Structured format with derived tasks
4. **For Production**: Fault-tolerant, scalable, monitored

## Innovation Highlights

1. **Derived Tasks**: Auto-generates 5 LLM training task types
2. **Smart Retry**: Respects rate limits, exponential backoff
3. **Dual Interface**: CLI + API for flexibility
4. **Zero Config**: Works immediately after `pnpm install`
5. **Production Ready**: Comprehensive logging and error handling

## Next Steps

1. **Run it**: `pnpm run scrape scrape KAFKA`
2. **Check data**: `head -n 1 output/kafka_llm_dataset.jsonl | jq '.'`
3. **Monitor**: `tail -f logs/combined.log`
4. **Train your LLM**: Use the JSONL files in your pipeline!

