# Architecture Deep Dive

## System Design Philosophy

This scraper is designed with three core principles:
1. **Reliability**: Must handle failures gracefully and recover automatically
2. **Efficiency**: Optimize for minimal API calls and memory usage
3. **Maintainability**: Clean, modular code that's easy to understand and extend

## Component Architecture

### 1. Jira API Client (`jiraClient.js`)

**Purpose**: Abstracts all Jira API interactions with built-in resilience.

**Key Features**:
- Axios-based HTTP client with retry middleware
- Automatic exponential backoff on failures
- Rate limiting with configurable delays
- Special handling for 429 (rate limit) responses
- Comprehensive error logging

**Request Flow**:
```
Request → Rate Limiter → Axios → Retry Logic → Response
                ↓ (if 429)      ↓ (if error)
           Wait & Retry     Exponential Backoff
```

**Design Pattern**: Singleton with async generators for efficient pagination

### 2. Checkpoint Manager (`checkpointManager.js`)

**Purpose**: Enable resumable scraping by tracking progress.

**State Machine**:
```
not-started → in-progress → completed
                  ↓
                failed
```

**Checkpoint Data**:
```json
{
  "projectKey": "KAFKA",
  "lastIssueKey": "KAFKA-12345",
  "lastIssueId": "12345",
  "processedCount": 150,
  "totalCount": 1000,
  "status": "in-progress",
  "lastUpdated": "2025-11-01T12:00:00.000Z"
}
```

**Recovery Strategy**:
1. On interruption, checkpoint is saved
2. On restart, load checkpoint
3. Resume from `lastIssueKey`
4. Continue processing

**Design Pattern**: File-based persistence with atomic writes

### 3. Data Transformer (`dataTransformer.js`)

**Purpose**: Convert raw Jira data into LLM-ready format.

**Transformation Pipeline**:
```
Raw Jira Issue
    ↓
Extract Metadata (issueType, status, priority, etc.)
    ↓
Clean Content (HTML → Text, sanitize)
    ↓
Extract Comments (author, body, timestamps)
    ↓
Generate Derived Tasks (5 types)
    ↓
JSONL Output
```

**Derived Task Types**:

1. **Summarization**: 
   - Input: Issue description
   - Output: Summary instruction with context
   - Use case: Train models to summarize technical issues

2. **Classification**:
   - Input: Description
   - Output: Type, priority, labels
   - Use case: Auto-classify new issues

3. **Question Answering**:
   - Input: Description + comments
   - Output: QA pairs
   - Use case: Build issue knowledge base

4. **Status Prediction**:
   - Input: Description
   - Output: Resolution status
   - Use case: Predict issue outcomes

5. **Component Identification**:
   - Input: Description
   - Output: Affected components
   - Use case: Route issues to correct teams

**Design Pattern**: Stream processing with append-only output

### 4. Jira Scraper (`jiraScraper.js`)

**Purpose**: Orchestrate the entire scraping process.

**Workflow**:
```
Initialize
    ↓
Load/Create Checkpoint
    ↓
Mark In Progress
    ↓
For Each Batch:
    ├─ Fetch Issues (via API Client)
    ├─ Transform Data (via Transformer)
    ├─ Save to JSONL
    └─ Update Checkpoint
    ↓
Mark Complete
```

**Concurrency Model**:
- Projects scraped sequentially (to respect rate limits)
- Within project, batches processed sequentially
- Transformations parallelizable (future enhancement)

**Design Pattern**: Orchestrator with async generators

### 5. Express API (`index.js`, `scrapeRoutes.js`)

**Purpose**: Provide RESTful interface for scraping control.

**API Design**:
- RESTful principles
- JSON payloads
- Background job processing
- Real-time status updates

**Middleware Stack**:
```
Request → JSON Parser → Logger → Router → Handler
                                      ↓
                                 Background Job
```

**Design Pattern**: MVC with background workers

## Data Flow

### Complete Scraping Flow

```
User Request (CLI/API)
    ↓
Jira Scraper
    ↓
Load Checkpoint ←──────────┐
    ↓                       │
Jira API Client             │
    ↓                       │
[Issue Batch] ──────────→ [Issue Batch]
    ↓                       │
Data Transformer            │
    ↓                       │
JSONL Append                │
    ↓                       │
Update Checkpoint ──────────┘
    ↓
More Batches? ─ Yes → Loop
    ↓ No
Mark Complete
```

## Error Handling Strategy

### Layered Error Handling

1. **Network Layer** (Axios Retry):
   - Retries network errors automatically
   - Exponential backoff
   - Maximum 5 attempts

2. **API Layer** (Jira Client):
   - Handles 429 with Retry-After header
   - Handles 5xx with exponential backoff
   - Validates responses

3. **Application Layer** (Scraper):
   - Saves checkpoint before failing
   - Logs detailed error information
   - Continues with next project on failure

4. **Data Layer** (Transformer):
   - Skips malformed issues
   - Logs transformation errors
   - Continues processing valid issues

### Error Recovery

```
Error Occurs
    ↓
Retry? ─ Yes → Exponential Backoff → Retry
    ↓ No
Log Error
    ↓
Save Checkpoint
    ↓
Continue? ─ Yes → Next Item
    ↓ No
Fail Gracefully
```

## Performance Optimizations

### 1. Batch Processing
- Fetch 50 issues per request (configurable)
- Reduces API calls by 98% vs. individual fetches
- Balance between memory and speed

### 2. Streaming Output
- Append-only JSONL writes
- No in-memory accumulation
- Handles unlimited dataset size

### 3. Efficient Data Structures
- JSON for checkpoints (human-readable + efficient)
- JSONL for output (streaming + line-oriented)
- Minimal object cloning

### 4. Rate Limiting
- Prevents API throttling
- Configurable delays
- Adaptive to server responses

### 5. Async/Await
- Non-blocking I/O
- Parallel where possible
- Clean error handling

## Scalability Considerations

### Current Limits
- Single process
- Sequential project processing
- File-based storage

### Scaling Paths

**Horizontal Scaling**:
```
Load Balancer
    ↓
┌───────────┬───────────┬───────────┐
│ Worker 1  │ Worker 2  │ Worker 3  │
│ (KAFKA)   │ (SPARK)   │ (HADOOP)  │
└───────────┴───────────┴───────────┘
    ↓           ↓           ↓
   S3         S3         S3
```

**Vertical Scaling**:
- Increase batch size
- Parallel transformations
- In-memory caching

**Database Integration**:
- Replace file checkpoints with Redis
- Store output in PostgreSQL
- Enable advanced querying

## Testing Strategy

### Unit Tests (Future)
- Test each module independently
- Mock external dependencies
- Cover edge cases

### Integration Tests (Future)
- Test full scraping flow
- Use Jira sandbox environment
- Verify checkpoint recovery

### Load Tests (Future)
- Simulate high-volume scraping
- Test rate limiting
- Verify memory usage

## Monitoring & Observability

### Current Logging
- Winston-based structured logging
- Multiple log levels
- File rotation

### Future Metrics
```
Prometheus Metrics:
- scrape_requests_total
- scrape_errors_total
- scrape_duration_seconds
- issues_processed_total
- checkpoint_saves_total
```

### Future Tracing
- OpenTelemetry integration
- Distributed tracing
- Performance profiling

## Security Considerations

### Current Security
- Public API, no authentication needed
- Rate limiting prevents abuse
- Input sanitization

### Future Security
- API key support for private Jira
- OAuth 2.0 integration
- Secrets management (Vault)
- HTTPS-only mode

## Configuration Management

### Current Approach
- Environment variables via dotenv
- Centralized config module
- Type coercion and validation

### Future Improvements
- JSON schema validation
- Configuration profiles (dev, prod)
- Dynamic configuration reload
- Remote configuration (Consul)

## Maintenance & Operations

### Deployment
```bash
# Current: Direct execution
pnpm start

# Future: Docker
docker-compose up

# Future: Kubernetes
kubectl apply -f deployment.yaml
```

### Backup Strategy
```
Checkpoints → Daily backup → S3
Output → Incremental sync → S3
Logs → CloudWatch/Elasticsearch
```

### Monitoring Checklist
- [ ] Disk space (output directory)
- [ ] Memory usage
- [ ] Error rate
- [ ] API response times
- [ ] Checkpoint staleness

## Conclusion

This architecture prioritizes:
1. **Reliability**: Checkpoints + retries + graceful degradation
2. **Efficiency**: Batch processing + streaming + rate limiting
3. **Maintainability**: Modular design + comprehensive logging

The system is production-ready for moderate scale and has clear paths for scaling to handle enterprise workloads.
