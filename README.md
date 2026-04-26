# PullRequestBot

A polling service that monitors GitHub pull requests and comments, evaluating and processing them using the askCopilot extension for automated PR workflow management.

## Features

- **GitHub PR Polling**: Monitors pull requests and comments in real-time
- **askCopilot Integration**: Sends PR comments to askCopilot extension for evaluation
- **Offline Processing**: Runs as independent background service
- **Automated Workflows**: Processes evaluation results and applies recommendations
- **Multi-Workspace Support**: Manages multiple repositories and workspaces
- **Configuration-Driven**: Flexible configuration for different repositories

## Quick Start

### Installation

```bash
git clone https://github.com/DerekJi/PullRequestBot.git
cd PullRequestBot
npm install
```

### Configuration

Create `.env` file:
```
GITHUB_TOKEN=your_github_token
GITHUB_REPO=owner/repo
ASK_COPILOT_PORT=49152
POLL_INTERVAL=30000
```

### Usage

```bash
# Start polling service
npm start

# Development mode with watch
npm run dev

# Run tests
npm test
```

## How It Works

```
GitHub PR Monitor
    ↓
Detect PR Comments
    ↓
Send to askCopilot Extension
    ↓
Get Evaluation Result
    ↓
Process & Apply Changes
    ↓
Update PR Status
```

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed documentation.

## Design Decisions

See [DESIGN_DECISIONS.md](./DESIGN_DECISIONS.md) for architectural decisions.

## Requirements

- Node.js >= 18
- GitHub API Token
- askCopilot Extension running (on configured port)

## Dependency

This service depends on **askCopilot** extension:
- Repository: https://github.com/DerekJi/askCopilot
- Must be running on accessible port (default: 49152)
- Provides `/evaluate` and `/generate-implementation` endpoints

## License

MIT
