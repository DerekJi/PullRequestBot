# Design Decisions

## 1. Polling vs. Webhook

### Decision

Use polling instead of webhooks.

### Rationale

| Aspect | Polling | Webhook |
|--------|---------|---------|
| Deployment | Simple, offline-friendly | Requires public endpoint |
| Firewall | Works behind NAT/firewall | Blocked by firewalls |
| Complexity | Simple retry logic | Complex auth handling |
| Dependency | Independent service | Depends on network config |

### Trade-offs

**Polling Pros:**
- Offline-capable
- No infrastructure needed
- Works everywhere

**Polling Cons:**
- Higher API usage
- Delayed responses
- Resource intensive at scale

**Decision: Polling is more suitable for offline service**

## 2. Dependency on askCopilot Extension

### Decision

Call askCopilot via HTTP instead of embedding LLM logic.

### Rationale

- Separation of concerns: Let askCopilot handle Copilot API
- Reusability: askCopilot can be used by other clients
- Simplicity: PullRequestBot focuses on GitHub integration
- VSCode integration: askCopilot already integrated with VSCode

### How It Works

```
PullRequestBot (standalone Node.js)
    ↓
HTTP Request to askCopilot
    ↓
askCopilot Extension (VSCode plugin)
    ↓
vscode.lm API → Copilot
```

## 3. Configuration Management

### Decision

Use environment variables + configuration file.

### Rationale

- Security: Sensitive data (tokens) in environment
- Flexibility: Different configs for dev/prod
- Standard: Industry-standard approach

### Configuration Structure

```
.env (environment variables)
├─ GITHUB_TOKEN
├─ ASK_COPILOT_PORT
└─ POLL_INTERVAL

config.yaml (repository-specific)
├─ repositories: [...]
├─ rules: {...}
└─ workflows: {...}
```

## 4. Polling Interval

### Decision

Configurable polling interval (default: 30 seconds).

### Rationale

- GitHub API rate limit: 60 requests/hour (unauthenticated)
- 30s interval = 120 calls/hour → reasonable buffer
- Configurable for different needs
- Can be adjusted based on repository size

## 5. Error Handling Strategy

### Decision

Exponential backoff for transient failures, exponential alert for persistent failures.

### Rationale

- Transient: Network hiccup → retry quickly
- Persistent: Service down → alert + reduce poll frequency

## 6. TypeScript for Node.js Service

### Decision

Use TypeScript instead of JavaScript.

### Rationale

- Type safety for complex integrations
- Better IDE support
- Easier debugging
- Easier to maintain

## 7. Modular Architecture

### Decision

Separate concerns into modules: poller, client, processor, config.

### Rationale

- Testability: Each module can be tested independently
- Reusability: Modules can be used elsewhere
- Maintainability: Clear responsibility boundaries
- Flexibility: Easy to replace/upgrade modules

### Module Dependencies

```
config
    ↓
poller ← GitHub API
    ↓
copilot-client ← askCopilot HTTP
    ↓
workflow-processor ← GitHub API
```

## 8. State Management

### Decision

Store processed comment IDs in local file/database to avoid reprocessing.

### Rationale

- Avoid duplicate processing
- Reduce API calls
- Track audit trail

### State Structure

```json
{
  "pr_12345": {
    "comment_ids": [1001, 1002, 1003],
    "last_checked": "2026-04-26T12:00:00Z",
    "status": "processed|failed|pending"
  }
}
```

## 9. Multi-Repository Support

### Decision

Support monitoring multiple repositories in single service.

### Rationale

- Efficiency: Single service handles multiple repos
- Scalability: Easier to manage
- Cost: Lower resource usage

### Configuration

```yaml
repositories:
  - owner/repo1
  - owner/repo2
  - owner/repo3
```

## 10. Graceful Degradation

### Decision

Continue polling if askCopilot is temporarily unavailable.

### Rationale

- Resilience: Don't fail completely
- Retry: Eventually reconnect when askCopilot available
- Logs: Record failures for monitoring

### Behavior

```
askCopilot unavailable
    ↓
Log warning
    ↓
Continue polling (without evaluation)
    ↓
Retry connection periodically
    ↓
Resume when available
```

## Future Roadmap

### Phase 1: MVP
- Basic polling
- askCopilot evaluation
- Simple workflows (label, comment)

### Phase 2: Automation
- Auto-fix common issues
- Auto-merge safe PRs
- Custom rule engine

### Phase 3: Intelligence
- Learn from patterns
- Predictive analysis
- Custom recommendations
