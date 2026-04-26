/**
 * PullRequestBot - Main entry point
 * 
 * Polls GitHub repositories and evaluates PR comments using askCopilot
 */

import { config } from './config';
import { PullRequestPoller } from './poller';
import { CopilotClient } from './copilot-client';
import { WorkflowProcessor } from './workflow-processor';

async function main() {
  console.log('PullRequestBot starting...');
  
  // Validate configuration
  if (!config.githubToken) {
    throw new Error('GITHUB_TOKEN environment variable is required');
  }

  if (!config.repositories || config.repositories.length === 0) {
    throw new Error('GITHUB_REPOSITORIES environment variable is required');
  }

  // Initialize components
  const copilotClient = new CopilotClient(
    config.askCopilotHost,
    config.askCopilotPort
  );

  const processor = new WorkflowProcessor(
    config.githubToken,
    copilotClient
  );

  const poller = new PullRequestPoller(
    config.githubToken,
    config.repositories,
    processor,
    config.pollInterval
  );

  // Test askCopilot connection
  console.log('Testing askCopilot connection...');
  try {
    const health = await copilotClient.getHealth();
    console.log(`✓ askCopilot available on ${health.workspace.name}`);
  } catch (error) {
    console.warn('⚠ askCopilot not available, polling will continue when it connects');
  }

  // Start polling
  console.log(`Starting to monitor repositories: ${config.repositories.join(', ')}`);
  console.log(`Poll interval: ${config.pollInterval}ms`);
  
  await poller.start();
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nTermination signal received...');
  process.exit(0);
});

// Start the bot
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
