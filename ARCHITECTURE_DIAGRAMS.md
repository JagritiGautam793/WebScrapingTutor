# System Architecture Diagrams

## High-Level System Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                   Jira Scraper System                            │
│                                                                   │
│  ┌──────────────┐                                                │
│  │    User      │                                                │
│  └──────┬───────┘                                                │
│         │                                                         │
│         ├─────────────┐                                          │
│         │             │                                          │
│    ┌────▼────┐   ┌───▼───┐                                      │
│    │   CLI   │   │  API  │                                      │
│    │  Tool   │   │Server │                                      │
│    └────┬────┘   └───┬───┘                                      │
│         │             │                                          │
│         └─────┬───────┘                                          │
│               │                                                   │
│         ┌─────▼──────────┐                                       │
│         │ Jira Scraper   │                                       │
│         │  Orchestrator  │                                       │
│         └─────┬──────────┘                                       │
│               │                                                   │
│     ┌─────────┼─────────┐                                        │
│     │         │         │                                        │
│ ┌───▼───┐ ┌──▼──┐  ┌───▼──────┐                                │
│ │ Jira  │ │Check│  │   Data   │                                │
│ │Client │ │point│  │Transform │                                │
│ └───┬───┘ └──┬──┘  └───┬──────┘                                │
│     │        │          │                                        │
│     │        │          │                                        │
│ ┌───▼────────▼──────────▼───┐                                   │
│ │    Apache Jira REST API    │                                   │
│ └────────────┬───────────────┘                                   │
│              │                                                    │
│      ┌───────┴────────┐                                          │
│      │                │                                          │
│  ┌───▼────┐      ┌────▼────┐                                    │
│  │Checkpt │      │  JSONL  │                                    │
│  │ Files  │      │ Output  │                                    │
│  └────────┘      └─────────┘                                    │
└─────────────────────────────────────────────────────────────────┘
```

## Data Flow

```
┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
│  Apache  │────▶│  Jira    │────▶│   Data   │────▶│  JSONL   │
│   Jira   │     │  Client  │     │Transform │     │  Output  │
└──────────┘     └──────────┘     └──────────┘     └──────────┘
     │                │                                    │
     │                │                                    │
  Issues         Pagination                           Training
  Comments      Rate Limiting                          Tasks
  Metadata      Retry Logic                           Generated
     │                │                                    │
     └────────────────┴────────────────────────────────────┘
              Continuous Loop Until Complete
```

## Request Flow with Error Handling

```
┌─────────────────────────────────────────────────────────────┐
│  Request Flow                                                │
│                                                               │
│  User Action                                                  │
│      │                                                        │
│      ▼                                                        │
│  ┌─────────────┐                                             │
│  │Start Scrape │                                             │
│  └──────┬──────┘                                             │
│         │                                                     │
│         ▼                                                     │
│  ┌──────────────┐    Load     ┌─────────────┐              │
│  │  Checkpoint  │◀────────────│  Checkpoint │              │
│  │   Manager    │             │    File     │              │
│  └──────┬───────┘             └─────────────┘              │
│         │                                                     │
│         ▼                                                     │
│  ┌──────────────┐                                            │
│  │ Jira Client  │                                            │
│  │ (with retry) │                                            │
│  └──────┬───────┘                                            │
│         │                                                     │
│         ├──────────┐                                         │
│         │          │                                         │
│         ▼          ▼                                         │
│    Success?    Failure?                                      │
│         │          │                                         │
│         │          ├─────► Retry Logic ───┐                 │
│         │          │       (Exponential)   │                 │
│         │          │                       │                 │
│         │          └─────► HTTP 429? ──────┤                 │
│         │          │       (Wait)          │                 │
│         │          │                       │                 │
│         │          └─────► HTTP 5xx? ──────┤                 │
│         │          │       (Backoff)       │                 │
│         │          │                       │                 │
│         │          └─────► Timeout? ───────┤                 │
│         │                  (Retry)         │                 │
│         │                                  │                 │
│         │          ┌───────────────────────┘                 │
│         │          │                                         │
│         ▼          ▼                                         │
│  ┌──────────────────┐                                        │
│  │  Data Transform  │                                        │
│  └──────┬───────────┘                                        │
│         │                                                     │
│         ├──────────┐                                         │
│         │          │                                         │
│         ▼          ▼                                         │
│  ┌──────────┐ ┌────────────┐                                │
│  │  JSONL   │ │ Checkpoint │                                │
│  │  Output  │ │   Save     │                                │
│  └──────────┘ └────────────┘                                │
│         │                                                     │
│         ▼                                                     │
│    Continue or Complete                                      │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

## Retry Logic Flow

```
Request Failed
     │
     ▼
  Attempt 1
     │
     ├──► Success? ──► Continue
     │
     └──► Failure
           │
           ├──► HTTP 429?
           │      │
           │      └──► Wait Retry-After (or 60s)
           │           └──► Retry
           │
           ├──► HTTP 5xx?
           │      │
           │      └──► Wait 2s (base delay)
           │           └──► Attempt 2
           │                  │
           │                  ├──► Success? ──► Continue
           │                  │
           │                  └──► Wait 4s (2 * 2)
           │                       └──► Attempt 3
           │                              │
           │                              ├──► Success? ──► Continue
           │                              │
           │                              └──► Wait 8s (2 * 4)
           │                                   └──► Attempt 4
           │                                          │
           │                                          ├──► Success? ──► Continue
           │                                          │
           │                                          └──► Wait 16s (2 * 8)
           │                                               └──► Attempt 5 (Final)
           │                                                      │
           │                                                      ├──► Success? ──► Continue
           │                                                      │
           │                                                      └──► Save Checkpoint
           │                                                           └──► Log Error
           │
           └──► Network Error?
                  │
                  └──► Same as 5xx
```

## Data Transformation Pipeline

```
┌─────────────────────────────────────────────────────────────┐
│  Raw Jira Issue                                              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │ {                                                       │ │
│  │   key: "KAFKA-12345",                                  │ │
│  │   fields: {                                            │ │
│  │     description: "<p>HTML content...</p>",            │ │
│  │     comment: { comments: [...] },                     │ │
│  │     status: {...},                                    │ │
│  │     ...                                               │ │
│  │   }                                                    │ │
│  │ }                                                       │ │
│  └────────────────────────────────────────────────────────┘ │
│                         │                                    │
│                         ▼                                    │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Extract Metadata                                       │ │
│  │  - issueKey, project, type, status, priority           │ │
│  │  - reporter, assignee, dates                           │ │
│  │  - labels, components, versions                        │ │
│  └────────────────────────────────────────────────────────┘ │
│                         │                                    │
│                         ▼                                    │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Convert Content                                        │ │
│  │  - HTML → Plain Text                                   │ │
│  │  - Remove control characters                           │ │
│  │  - Sanitize null bytes                                 │ │
│  └────────────────────────────────────────────────────────┘ │
│                         │                                    │
│                         ▼                                    │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Generate Derived Tasks                                 │ │
│  │                                                          │ │
│  │  ┌─────────────────────────────────────────┐           │ │
│  │  │ 1. Summarization Task                    │           │ │
│  │  │    input: description                    │           │ │
│  │  │    context: type, status, priority       │           │ │
│  │  └─────────────────────────────────────────┘           │ │
│  │                                                          │ │
│  │  ┌─────────────────────────────────────────┐           │ │
│  │  │ 2. Classification Task                   │           │ │
│  │  │    input: description                    │           │ │
│  │  │    output: type, priority, labels        │           │ │
│  │  └─────────────────────────────────────────┘           │ │
│  │                                                          │ │
│  │  ┌─────────────────────────────────────────┐           │ │
│  │  │ 3. Question Answering (if comments)      │           │ │
│  │  │    context: description                  │           │ │
│  │  │    discussion: formatted comments        │           │ │
│  │  └─────────────────────────────────────────┘           │ │
│  │                                                          │ │
│  │  ┌─────────────────────────────────────────┐           │ │
│  │  │ 4. Status Prediction                     │           │ │
│  │  │    input: description                    │           │ │
│  │  │    output: status, resolution            │           │ │
│  │  └─────────────────────────────────────────┘           │ │
│  │                                                          │ │
│  │  ┌─────────────────────────────────────────┐           │ │
│  │  │ 5. Component Identification (if exists)  │           │ │
│  │  │    input: description                    │           │ │
│  │  │    output: [components]                  │           │ │
│  │  └─────────────────────────────────────────┘           │ │
│  └────────────────────────────────────────────────────────┘ │
│                         │                                    │
│                         ▼                                    │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Transformed JSONL Output                               │ │
│  │  {                                                       │ │
│  │    metadata: {...},                                     │ │
│  │    content: { description, comments },                  │ │
│  │    derived_tasks: [5 tasks],                           │ │
│  │    raw_url: "...",                                     │ │
│  │    scraped_at: "..."                                   │ │
│  │  }                                                       │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## Checkpoint System

```
┌────────────────────────────────────────────────────────┐
│  Checkpoint System                                      │
│                                                          │
│  Start Scraping                                         │
│       │                                                  │
│       ▼                                                  │
│  ┌─────────────┐                                        │
│  │Load         │                                        │
│  │Checkpoint?  │──No──► Start from beginning          │
│  └──────┬──────┘                                        │
│         │                                                │
│        Yes                                              │
│         │                                                │
│         ▼                                                │
│  ┌──────────────┐                                       │
│  │Resume from   │                                       │
│  │lastIssueKey  │                                       │
│  └──────┬───────┘                                       │
│         │                                                │
│         ▼                                                │
│  ┌──────────────┐                                       │
│  │Process Batch │                                       │
│  │(50 issues)   │                                       │
│  └──────┬───────┘                                       │
│         │                                                │
│         ▼                                                │
│  ┌──────────────┐                                       │
│  │Save          │◀─────┐                                │
│  │Checkpoint    │      │                                │
│  └──────┬───────┘      │                                │
│         │              │                                │
│         ▼              │                                │
│  More batches?────Yes──┘                                │
│         │                                                │
│        No                                               │
│         │                                                │
│         ▼                                                │
│  ┌──────────────┐                                       │
│  │Mark Complete │                                       │
│  └──────────────┘                                       │
│                                                          │
│  Checkpoint File:                                       │
│  {                                                       │
│    projectKey: "KAFKA",                                 │
│    lastIssueKey: "KAFKA-1234",                         │
│    processedCount: 150,                                 │
│    totalCount: 15000,                                   │
│    status: "in-progress",                              │
│    lastUpdated: "2025-11-02T12:30:00.000Z"            │
│  }                                                       │
└────────────────────────────────────────────────────────┘
```

## Component Interaction

```
┌─────────────────────────────────────────────────────────────┐
│                                                               │
│  ┌───────────┐         ┌───────────┐         ┌──────────┐  │
│  │  Express  │────────▶│   Jira    │────────▶│  Jira    │  │
│  │  Server   │         │  Scraper  │         │  Client  │  │
│  └───────────┘         └───────────┘         └─────┬────┘  │
│       │                      │                      │        │
│       │                      │                      ▼        │
│       │                      │               ┌──────────┐   │
│       │                      │               │  Apache  │   │
│       │                      │               │   Jira   │   │
│       │                      │               │   API    │   │
│       │                      │               └──────────┘   │
│       │                      │                               │
│       │                      ▼                               │
│       │               ┌───────────┐                         │
│       │               │Checkpoint │                         │
│       │               │  Manager  │                         │
│       │               └─────┬─────┘                         │
│       │                     │                               │
│       │                     ▼                               │
│       │              ┌─────────────┐                        │
│       │              │ checkpoint/ │                        │
│       │              │   *.json    │                        │
│       │              └─────────────┘                        │
│       │                                                      │
│       ▼                                                      │
│  ┌───────────┐         ┌───────────┐                       │
│  │   Data    │────────▶│  output/  │                       │
│  │Transform  │         │  *.jsonl  │                       │
│  └───────────┘         └───────────┘                       │
│       │                                                      │
│       ▼                                                      │
│  ┌───────────┐                                              │
│  │  Logger   │                                              │
│  └─────┬─────┘                                              │
│        │                                                     │
│        ▼                                                     │
│  ┌───────────┐                                              │
│  │   logs/   │                                              │
│  │  *.log    │                                              │
│  └───────────┘                                              │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

## Directory Structure

```
scraper/
│
├── src/                          # Source code
│   ├── config/
│   │   └── config.js            # Configuration loader
│   │
│   ├── services/
│   │   ├── jiraClient.js        # API client with retry
│   │   ├── jiraScraper.js       # Main orchestrator
│   │   ├── checkpointManager.js # Resume capability
│   │   └── dataTransformer.js   # Data transformation
│   │
│   ├── routes/
│   │   └── scrapeRoutes.js      # Express routes
│   │
│   ├── utils/
│   │   ├── logger.js            # Winston logger
│   │   └── helpers.js           # Utility functions
│   │
│   ├── index.js                 # Express server
│   └── cli.js                   # CLI tool
│
├── output/                       # Generated data
│   ├── kafka_llm_dataset.jsonl
│   ├── spark_llm_dataset.jsonl
│   └── hadoop_llm_dataset.jsonl
│
├── checkpoints/                  # Resume state
│   ├── kafka_checkpoint.json
│   ├── spark_checkpoint.json
│   └── hadoop_checkpoint.json
│
├── logs/                         # Application logs
│   ├── combined.log
│   ├── error.log
│   ├── exceptions.log
│   └── rejections.log
│
├── Documentation                 # Guides
│   ├── README.md
│   ├── QUICKSTART.md
│   ├── TESTING.md
│   ├── DATA_FORMAT.md
│   ├── SUMMARY.md
│   ├── PROJECT_OVERVIEW.md
│   ├── DOCUMENTATION_INDEX.md
│   └── ASSIGNMENT_SUMMARY.md
│
├── example_output.json          # Sample output
├── .env                          # Configuration
├── .env.example                  # Config template
├── package.json                  # Dependencies
└── .gitignore                    # Git ignore rules
```

---

**For detailed architecture explanation, see README.md → "Architecture Overview"**
