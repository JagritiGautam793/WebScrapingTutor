# Jira Scraper for LLM Training

A robust, fault-tolerant data scraping and transformation pipeline that extracts public issue data from Apache's Jira instance and converts it into a format suitable for training Large Language Models (LLMs).

## 🌟 Features

- **Efficient API-Based Scraping**: Leverages Jira REST API instead of HTML scraping for reliable data extraction
- **Fault-Tolerant Architecture**: Automatic retry with exponential backoff, handles network failures gracefully
- **Resumable Operations**: Checkpoint system allows scraping to resume from the last successful state
- **Rate Limiting**: Built-in rate limiting to respect API constraints and avoid 429 errors
- **Concurrent Processing**: Efficiently processes multiple projects
- **Data Transformation**: Converts raw Jira data into structured JSONL format with derived tasks for LLM training
- **Comprehensive Logging**: Winston-based logging with multiple log levels and file outputs
- **RESTful API**: Express-based API for programmatic control
- **CLI Interface**: Command-line tool for direct scraping operations

## 🎯 Start Here

**New to the project?** Start with these:

1. **[PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md)** - High-level overview (5 min read)
2. **[QUICKSTART.md](QUICKSTART.md)** - Get running in 2 minutes
3. **[README.md](README.md)** - Comprehensive documentation

## 📖 Documentation Files

### Core Documentation

| File | Purpose | Best For |
|------|---------|----------|
| **[PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md)** | High-level project summary | Quick understanding |
| **[README.md](README.md)** | Complete guide (setup, architecture, usage) | Deep dive |
| **[QUICKSTART.md](QUICKSTART.md)** | Quick reference + testing commands | Getting started fast |
| **[SUMMARY.md](SUMMARY.md)** | Project summary + deliverables | Overview of what's included |

### Technical Reference

| File | Purpose | Best For |
|------|---------|----------|
| **[DATA_FORMAT.md](DATA_FORMAT.md)** | Output format specification | Understanding output structure |
| **[TESTING.md](TESTING.md)** | Complete testing procedures | Verifying all features work |
| **[example_output.json](example_output.json)** | Sample output record | Seeing actual output format |

## 🔍 Quick Reference

### By Task

**Want to...** | **See**
---|---
Get started quickly | [QUICKSTART.md](QUICKSTART.md)
Understand the system | [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md)
Learn architecture | [README.md](README.md) → Architecture section
Configure settings | [.env.example](.env.example)
Verify output format | [DATA_FORMAT.md](DATA_FORMAT.md)
Test features | [TESTING.md](TESTING.md)
Check progress | [QUICKSTART.md](QUICKSTART.md) → Check Progress
Resume scraping | [QUICKSTART.md](QUICKSTART.md) → Resume
View examples | [example_output.json](example_output.json)
Troubleshoot | [README.md](README.md) → Edge Cases

### By Feature

**Feature** | **Documentation**
---|---
Rate Limiting | [README.md](README.md), [TESTING.md](TESTING.md)
Retry Logic | [README.md](README.md), [TESTING.md](TESTING.md)
Checkpoints | [README.md](README.md), [QUICKSTART.md](QUICKSTART.md), [TESTING.md](TESTING.md)
Data Format | [DATA_FORMAT.md](DATA_FORMAT.md), [example_output.json](example_output.json)
API Usage | [README.md](README.md) → API Endpoints
CLI Usage | [QUICKSTART.md](QUICKSTART.md)
Error Handling | [README.md](README.md) → Edge Cases, [TESTING.md](TESTING.md)

## 📝 Common Questions

### Q: How do I get started?
**A:** See [QUICKSTART.md](QUICKSTART.md) - section "Initial Setup"

### Q: What's the output format?
**A:** See [DATA_FORMAT.md](DATA_FORMAT.md) or [example_output.json](example_output.json)

### Q: How do I test if it's working?
**A:** See [TESTING.md](TESTING.md) or [QUICKSTART.md](QUICKSTART.md) → Testing section

### Q: How do I verify the output?
**A:** See [QUICKSTART.md](QUICKSTART.md) → "Understanding the Output Format"

### Q: How does retry logic work?
**A:** See [README.md](README.md) → "Edge Cases Handled" and [TESTING.md](TESTING.md) → "Request Failures & Retries"

### Q: How do I resume interrupted scraping?
**A:** See [QUICKSTART.md](QUICKSTART.md) → "Resume Interrupted Scraping" or [TESTING.md](TESTING.md) → "Checkpoint/Resume Tests"

### Q: How do I check for rate limiting?
**A:** See [TESTING.md](TESTING.md) → "Test HTTP 429 Rate Limiting"

### Q: What edge cases are handled?
**A:** See [README.md](README.md) → "Edge Cases Handled"

### Q: How do I customize configuration?
**A:** See [README.md](README.md) → "Configuration" or edit `.env`

### Q: What's the system architecture?
**A:** See [README.md](README.md) → "Architecture Overview"

## 🗂️ File Organization

```
Documentation Structure:

📄 Overview Layer
├── PROJECT_OVERVIEW.md    → Quick project introduction
└── SUMMARY.md             → Project summary & deliverables

📄 Getting Started Layer
├── QUICKSTART.md          → Quick start + common tasks
└── README.md              → Comprehensive guide

📄 Technical Reference Layer
├── DATA_FORMAT.md         → Output format specification
├── TESTING.md             → Testing procedures
└── example_output.json    → Sample output

📄 Configuration Layer
├── .env.example           → Example configuration
└── .env                   → Your configuration

📁 Source Code
└── src/                   → Implementation
    ├── config/
    ├── services/
    ├── routes/
    └── utils/
```

## 🎯 Use Cases

### I want to...

**...understand what this project does**
→ Read [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md) (5 min)

**...get it running quickly**
→ Follow [QUICKSTART.md](QUICKSTART.md) (2 min)

**...understand how it works**
→ Read [README.md](README.md) Architecture section (15 min)

**...verify the output format**
→ Check [DATA_FORMAT.md](DATA_FORMAT.md) and [example_output.json](example_output.json)

**...test all features**
→ Follow [TESTING.md](TESTING.md)

**...configure for my needs**
→ Edit `.env` based on [.env.example](.env.example)

**...troubleshoot issues**
→ Check [TESTING.md](TESTING.md) troubleshooting sections

**...understand edge case handling**
→ Read [README.md](README.md) → "Edge Cases Handled"

**...see example API usage**
→ Read [README.md](README.md) → "API Endpoints"

**...learn about optimizations**
→ Read [README.md](README.md) → "Optimization Strategies"

## 🏗️ Architecture Overview

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                     Jira Scraper System                      │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌─────────────┐      ┌──────────────┐      ┌────────────┐ │
│  │   Express   │─────→│ Jira Scraper │─────→│ Checkpoint │ │
│  │   API       │      │  Orchestrator│      │  Manager   │ │
│  └─────────────┘      └──────────────┘      └────────────┘ │
│         │                     │                              │
│         │                     ↓                              │
│         │             ┌──────────────┐                       │
│         │             │ Jira API     │                       │
│         │             │ Client       │                       │
│         │             └──────────────┘                       │
│         │                     │                              │
│         │                     ↓                              │
│         │             ┌──────────────┐      ┌────────────┐  │
│         └────────────→│    Data      │─────→│   JSONL    │  │
│                       │ Transformer  │      │  Output    │  │
│                       └──────────────┘      └────────────┘  │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

### Key Design Decisions

1. **API-Based Approach**: Instead of HTML scraping, we use Jira's REST API which provides:
   - Structured, reliable data
   - Better performance
   - Built-in pagination
   - Less prone to breaking changes

2. **Checkpoint System**: Each project maintains a checkpoint file that tracks:
   - Last processed issue
   - Total progress
   - Scraping status
   - Allows resumption after interruption

3. **Rate Limiting & Retry Logic**:
   - Configurable request delays between API calls
   - Exponential backoff for failed requests
   - Special handling for 429 (rate limit) and 5xx (server errors)

4. **Data Transformation Pipeline**:
   - Extracts metadata, descriptions, and comments
   - Generates derived tasks for LLM training (summarization, classification, QA, etc.)
   - Outputs to JSONL for efficient streaming

## 🚀 Setup Instructions

### Prerequisites

- Node.js (v18 or higher)
- pnpm (v8 or higher)

### Installation

1. **Clone or navigate to the project directory:**
   ```bash
   cd scraper
   ```

2. **Install dependencies using pnpm:**
   ```bash
   pnpm install
   ```

3. **Set up environment variables:**
   ```bash
   cp .env.example .env
   ```

4. **Edit `.env` file to configure projects and settings:**
   ```bash
   # Customize the projects you want to scrape
   JIRA_PROJECTS=KAFKA,SPARK,HADOOP
   
   # Adjust rate limiting based on your needs
   MAX_REQUESTS_PER_MINUTE=60
   REQUEST_DELAY_MS=1000
   ```

### Directory Structure

```
scraper/
├── src/
│   ├── config/
│   │   └── config.js           # Configuration management
│   ├── services/
│   │   ├── jiraClient.js       # Jira API client with retry logic
│   │   ├── jiraScraper.js      # Main scraper orchestrator
│   │   ├── checkpointManager.js # Checkpoint/resume system
│   │   └── dataTransformer.js  # Data transformation pipeline
│   ├── routes/
│   │   └── scrapeRoutes.js     # Express API routes
│   ├── utils/
│   │   ├── logger.js           # Winston logger setup
│   │   └── helpers.js          # Helper functions
│   ├── index.js                # Express server entry point
│   └── cli.js                  # CLI tool
├── data/                       # Raw data storage (created automatically)
├── checkpoints/                # Checkpoint files (created automatically)
├── output/                     # JSONL output files (created automatically)
├── logs/                       # Log files (created automatically)
├── package.json
├── .env
└── README.md
```

## ⚙️ Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `JIRA_BASE_URL` | Apache Jira base URL | `https://issues.apache.org/jira` |
| `JIRA_PROJECTS` | Comma-separated project keys | `KAFKA,SPARK,HADOOP` |
| `MAX_REQUESTS_PER_MINUTE` | Rate limit for API requests | `60` |
| `REQUEST_DELAY_MS` | Delay between requests | `1000` |
| `PORT` | Express server port | `3000` |
| `MAX_RETRIES` | Maximum retry attempts | `5` |
| `RETRY_DELAY_MS` | Base retry delay | `2000` |
| `BACKOFF_MULTIPLIER` | Exponential backoff multiplier | `2` |
| `LOG_LEVEL` | Logging level | `info` |

### Configurable Projects

To scrape different Apache projects, simply update the `JIRA_PROJECTS` variable in `.env`:

```env
# Examples:
JIRA_PROJECTS=KAFKA,SPARK,HADOOP
JIRA_PROJECTS=CASSANDRA,HBASE,ZOOKEEPER
JIRA_PROJECTS=FLINK,STORM,SAMZA
```

## 📖 Usage

### Method 1: CLI Tool (Recommended for Direct Scraping)

**Scrape all configured projects:**
```bash
pnpm run scrape scrape-all
```

**Scrape a specific project:**
```bash
pnpm run scrape scrape KAFKA
```

**Check scraping status:**
```bash
# All projects
pnpm run scrape status

# Specific project
pnpm run scrape status KAFKA
```

### Method 2: Express API Server

**Start the server:**
```bash
pnpm start
```

**For development with auto-reload:**
```bash
pnpm run dev
```

The server will start on `http://localhost:3000` (or the port specified in `.env`).

## 🔌 API Endpoints

### Health Check
```http
GET /api/scrape/health
```

**Response:**
```json
{
  "success": true,
  "status": "healthy",
  "timestamp": "2025-11-01T12:00:00.000Z"
}
```

### Get All Projects Status
```http
GET /api/scrape/status
```

**Response:**
```json
{
  "success": true,
  "data": {
    "KAFKA": {
      "status": "running",
      "stats": {
        "projectKey": "KAFKA",
        "processedCount": 150,
        "totalIssues": 1000,
        "errorCount": 2
      },
      "startedAt": "2025-11-01T12:00:00.000Z"
    }
  }
}
```

### Get Project Status
```http
GET /api/scrape/status/:projectKey
```

**Example:**
```bash
curl http://localhost:3000/api/scrape/status/KAFKA
```

### Start Scraping All Projects
```http
POST /api/scrape/start
Content-Type: application/json

{
  "resume": true,
  "batchSize": 50
}
```

### Start Scraping Specific Project
```http
POST /api/scrape/start/:projectKey
Content-Type: application/json

{
  "resume": true,
  "batchSize": 50
}
```

**Example:**
```bash
curl -X POST http://localhost:3000/api/scrape/start/KAFKA \
  -H "Content-Type: application/json" \
  -d '{"resume": true, "batchSize": 50}'
```

## 📊 Data Format

### Output Format (JSONL)

Each line in the output file (`output/<project>_llm_dataset.jsonl`) contains a JSON object with the following structure:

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
    "description": "Issue description text...",
    "comments": [
      {
        "id": "123",
        "author": "John Doe",
        "body": "Comment text...",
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
      "input": "Issue description...",
      "output": {
        "type": "Bug",
        "priority": "Major",
        "labels": ["performance", "bug"]
      }
    },
    {
      "task_type": "question_answering",
      "instruction": "Based on the issue discussion, answer questions about the problem:",
      "context": "Issue description...",
      "discussion": "John Doe: Comment 1...\n\nJane Smith: Comment 2..."
    },
    {
      "task_type": "status_prediction",
      "instruction": "Predict the resolution status based on the issue description:",
      "input": "Issue description...",
      "output": {
        "status": "Resolved",
        "resolution": "Fixed"
      }
    },
    {
      "task_type": "component_identification",
      "instruction": "Identify the components affected by this issue:",
      "input": "Issue description...",
      "output": ["core", "streams"]
    }
  ],
  "raw_url": "https://issues.apache.org/jira/browse/KAFKA-12345",
  "scraped_at": "2025-11-01T12:00:00.000Z"
}
```

### Derived Tasks for LLM Training

The system generates five types of derived tasks from each issue:

1. **Summarization**: Train the model to summarize Jira issues
2. **Classification**: Learn to classify issue types, priorities, and labels
3. **Question Answering**: Extract insights from issue discussions
4. **Status Prediction**: Predict resolution outcomes
5. **Component Identification**: Identify affected system components

## 🛡️ Edge Cases Handled

### Network & API Errors

1. **Rate Limiting (HTTP 429)**:
   - Respects `Retry-After` header
   - Falls back to 60-second wait if header is missing
   - Automatically retries after waiting

2. **Server Errors (5xx)**:
   - Exponential backoff retry strategy
   - Configurable max retries (default: 5)
   - Logs error details for debugging

3. **Network Timeouts**:
   - 30-second timeout per request
   - Automatic retry with backoff
   - Graceful error handling

4. **Connection Failures**:
   - Detects network errors
   - Implements retry logic
   - Saves checkpoint before failing

### Data Quality Issues

1. **Malformed Data**:
   - Validates JSON responses
   - Sanitizes text (removes null bytes, control characters)
   - Handles missing fields gracefully

2. **Empty or Null Fields**:
   - Default values for missing data
   - Null-safe access patterns
   - Filters out invalid entries

3. **HTML Content**:
   - Converts HTML descriptions to plain text
   - Handles HTML entities
   - Preserves formatting where appropriate

4. **Large Comments**:
   - Streams data to prevent memory issues
   - Processes in batches
   - Handles pagination for comments

### Operational Edge Cases

1. **Interruption Recovery**:
   - Checkpoint saved after each batch
   - Resume from last successful state
   - No data loss on interruption

2. **Disk Space**:
   - JSONL format for efficient storage
   - Streaming writes prevent memory overflow
   - Compressed logging

3. **Concurrent Scraping**:
   - Thread-safe checkpoint management
   - Independent project scraping
   - Status tracking per project

## ⚡ Optimization Strategies

### 1. API-Based Approach vs. HTML Scraping

**Why API is Superior:**
- **Reliability**: Structured data, no DOM parsing fragility
- **Performance**: Native JSON format, no HTML parsing overhead
- **Scalability**: Built-in pagination and filtering
- **Maintenance**: Less prone to breaking changes

### 2. Request Optimization

- **Batch Fetching**: Fetch 50 issues per request (configurable)
- **Field Selection**: Request only needed fields using `fields` parameter
- **Expand Usage**: Get comments and changelog in single request using `expand`

### 3. Rate Limiting Strategy

- **Adaptive Delays**: Configurable delay between requests
- **Burst Prevention**: Tracks request timing
- **429 Handling**: Respects server rate limits

### 4. Memory Efficiency

- **Streaming JSONL**: Append mode prevents loading entire dataset
- **Batch Processing**: Process issues in chunks
- **Garbage Collection**: Clear processed data from memory

### 5. Checkpoint System

- **Granular Checkpoints**: Save after each batch
- **Fast Recovery**: Resume from exact stopping point
- **State Persistence**: JSON-based checkpoint files

### 6. Concurrent Operations

- **Async/Await**: Non-blocking I/O operations
- **Generator Pattern**: Efficient iteration over large datasets
- **Promise-based**: Clean asynchronous code

### 7. Error Recovery

- **Exponential Backoff**: Prevents server overload during retries
- **Retry Budget**: Maximum retry attempts to prevent infinite loops
- **Graceful Degradation**: Continue with other projects on failure

## Future Improvements

### Performance Enhancements

1. **Parallel Project Scraping**: Use worker threads or clustering
2. **Redis Caching**: Cache frequently accessed data
3. **Database Storage**: PostgreSQL for better query capabilities

### Feature Additions

1. **Incremental Updates**: Only fetch new/updated issues
2. **Real-time Webhooks**: Listen for Jira updates
3. **Data Validation**: Schema validation for output
4. **Quality Metrics**: Track data quality scores
5. **Export Formats**: Support CSV, Parquet, etc.
6. **Filtering Options**: User-defined filters for issues

### Data Quality

1. **Deduplication**: Remove duplicate issues
2. **Data Enrichment**: Add external context
3. **Sentiment Analysis**: Analyze comment sentiment
4. **Entity Extraction**: Extract named entities

### Scalability

1. **Distributed Scraping**: Multiple workers
2. **Queue System**: RabbitMQ or Redis Queue

## 📝 Logging

Logs are written to the `logs/` directory:

- `combined.log`: All logs
- `error.log`: Error-level logs only
- `exceptions.log`: Uncaught exceptions
- `rejections.log`: Unhandled promise rejections

Console output includes colored, formatted logs for easy debugging.
