# Architecture

## Overview

`PullRequestBot` is an offline polling service that monitors GitHub pull requests and integrates with the askCopilot VSCode extension for automated PR evaluation and workflow management.

## Components

### 1. GitHub Polling Layer

**File:** `src/poller.ts`

Responsibilities:
- Monitor GitHub repositories for new PRs and comments
- Fetch PR details from GitHub API
- Track processed comments to avoid duplicates
- Implement retry logic for failed requests

### 2. askCopilot Integration Layer

**File:** `src/copilot-client.ts`

Responsibilities:
- Connect to askCopilot extension via HTTP
- Send PR comments for evaluation
- Handle dynamic port discovery
- Retry on connection failures

### 3. Workflow Processor

**File:** `src/workflow-processor.ts`

Responsibilities:
- Process evaluation results
- Decide on actions (auto-fix, add labels, request review)
- Execute GitHub API updates
- Log decisions for audit trail

### 4. Configuration Management

**File:** `src/config.ts`

Responsibilities:
- Load configuration from environment
- Validate required settings
- Provide default values

## Data Flow

```
GitHub API (Poll PRs)
    ↓
Detect new PR comment
    ↓
askCopilot HTTP Client
    ↓
/evaluate endpoint
    ↓
Get evaluation result
    ↓
Workflow Processor
    ↓
GitHub API (Apply changes)
    ↓
Update PR (labels, status, comments)
```

## Multi-Repository Support

```
Config: repositories = ["owner/repo1", "owner/repo2", ...]
    ↓
For each repository:
  - Poll for new comments
  - Send to askCopilot
  - Process results
    ↓
Sleep (POLL_INTERVAL)
    ↓
Repeat
```

## Port Discovery

```
askCopilot Extension (VSCode 1)
├─ Port: 49152
└─ /health endpoint

askCopilot Extension (VSCode 2)
├─ Port: 49153
└─ /health endpoint

PullRequestBot
├─ Try ports in range
├─ Call /health to verify
└─ Store port for batch operations
```

## Error Handling

- Connection failures: Retry with exponential backoff
- GitHub API rate limits: Respect rate-limit headers, implement queue
- Invalid evaluations: Log and skip, notify admin
- askCopilot unavailable: Pause polling, retry periodically
