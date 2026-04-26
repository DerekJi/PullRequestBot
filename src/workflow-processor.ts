/**
 * WorkflowProcessor - Process evaluation results and apply workflows
 */

import axios from 'axios';
import { CopilotClient, EvaluationResponse } from './copilot-client';
import { PullRequest, PRComment } from './poller';

export interface ProcessRequest {
  repository: string;
  pr: PullRequest;
  comment: PRComment;
}

export class WorkflowProcessor {
  private githubApiUrl = 'https://api.github.com';
  private authHeaders: Record<string, string>;

  constructor(
    private githubToken: string,
    private copilotClient: CopilotClient
  ) {
    this.authHeaders = {
      'Authorization': `token ${githubToken}`,
      'Accept': 'application/vnd.github.v3+json',
    };
  }

  async process(request: ProcessRequest): Promise<void> {
    const { repository, pr, comment } = request;
    
    try {
      console.log(`Processing comment ${comment.id} on ${repository}#${pr.number}`);

      // Evaluate the comment
      const evaluation = await this.copilotClient.evaluate({
        pr_number: pr.number,
        pr_title: pr.title,
        pr_body: pr.body,
        pr_author: pr.author,
        comment_author: comment.author,
        comment_body: comment.body,
        repository,
      });

      console.log(`Evaluation: actionable=${evaluation.is_actionable}, confidence=${evaluation.confidence}`);

      // Handle evaluation result
      if (evaluation.is_actionable && evaluation.confidence >= 0.7) {
        // If recommendation is clear and confident, apply workflow
        await this.applyWorkflow(request, evaluation);
      } else if (evaluation.requires_manual_review) {
        // Request review from maintainer
        await this.requestReview(repository, pr.number, evaluation);
      } else {
        console.log('Comment not actionable, skipping');
      }
    } catch (error) {
      console.error(`Error processing comment: ${error}`);
    }
  }

  private async applyWorkflow(
    request: ProcessRequest,
    evaluation: EvaluationResponse
  ): Promise<void> {
    const { repository, pr } = request;

    // Add labels based on action type
    if (evaluation.action_type === 'docs_update') {
      await this.addLabel(repository, pr.number, 'documentation');
    } else if (evaluation.action_type === 'test_addition') {
      await this.addLabel(repository, pr.number, 'tests');
    }

    // Add a comment with the suggestion
    await this.addComment(
      repository,
      pr.number,
      this.formatEvaluationComment(evaluation)
    );
  }

  private async requestReview(
    repository: string,
    prNumber: number,
    evaluation: EvaluationResponse
  ): Promise<void> {
    const comment = `## Review Requested\n\n${evaluation.reason}\n\n**Safety Concerns:**\n${evaluation.safety_concerns.map(c => `- ${c}`).join('\n')}`;
    
    await this.addComment(repository, prNumber, comment);
  }

  private async addLabel(
    repository: string,
    prNumber: number,
    label: string
  ): Promise<void> {
    try {
      await axios.post(
        `${this.githubApiUrl}/repos/${repository}/issues/${prNumber}/labels`,
        { labels: [label] },
        { headers: this.authHeaders }
      );
      console.log(`Added label: ${label}`);
    } catch (error) {
      console.error(`Failed to add label: ${error}`);
    }
  }

  private async addComment(
    repository: string,
    prNumber: number,
    comment: string
  ): Promise<void> {
    try {
      await axios.post(
        `${this.githubApiUrl}/repos/${repository}/issues/${prNumber}/comments`,
        { body: comment },
        { headers: this.authHeaders }
      );
      console.log('Added comment');
    } catch (error) {
      console.error(`Failed to add comment: ${error}`);
    }
  }

  private formatEvaluationComment(evaluation: EvaluationResponse): string {
    return `## askCopilot Evaluation\n\n**Actionable:** ${evaluation.is_actionable}\n**Confidence:** ${(evaluation.confidence * 100).toFixed(0)}%\n**Type:** ${evaluation.action_type}\n**Risk Level:** ${evaluation.risk_level}\n\n${evaluation.reason}\n\n### Suggested Changes\n${evaluation.suggested_changes}`;
  }
}
