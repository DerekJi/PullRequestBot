/**
 * PullRequestPoller - GitHub PR polling service
 */

import axios from 'axios';
import { WorkflowProcessor } from './workflow-processor';

export interface PRComment {
  id: number;
  body: string;
  author: string;
  created_at: string;
}

export interface PullRequest {
  number: number;
  title: string;
  body: string;
  author: string;
  branch: string;
  comments: PRComment[];
}

export class PullRequestPoller {
  private githubApiUrl = 'https://api.github.com';
  private authHeaders: Record<string, string>;
  private processedComments: Set<string> = new Set();

  constructor(
    private githubToken: string,
    private repositories: string[],
    private processor: WorkflowProcessor,
    private pollInterval: number
  ) {
    this.authHeaders = {
      'Authorization': `token ${githubToken}`,
      'Accept': 'application/vnd.github.v3+json',
    };
  }

  async start(): Promise<void> {
    console.log('Starting PR polling...');
    
    // eslint-disable-next-line no-constant-condition
    while (true) {
      try {
        await this.poll();
      } catch (error) {
        console.error('Error during polling:', error);
      }
      
      await this.sleep(this.pollInterval);
    }
  }

  private async poll(): Promise<void> {
    for (const repo of this.repositories) {
      try {
        console.log(`Checking repository: ${repo}`);
        const prs = await this.fetchOpenPRs(repo);
        
        for (const pr of prs) {
          const comments = await this.fetchPRComments(repo, pr.number);
          
          for (const comment of comments) {
            const commentKey = `${repo}#${pr.number}-${comment.id}`;
            
            if (!this.processedComments.has(commentKey)) {
              await this.processor.process({
                repository: repo,
                pr: pr,
                comment: comment,
              });
              
              this.processedComments.add(commentKey);
            }
          }
        }
      } catch (error) {
        console.error(`Error processing ${repo}:`, error);
      }
    }
  }

  private async fetchOpenPRs(repo: string): Promise<PullRequest[]> {
    const response = await axios.get(
      `${this.githubApiUrl}/repos/${repo}/pulls?state=open`,
      { headers: this.authHeaders }
    );
    
    return response.data.map((pr: any) => ({
      number: pr.number,
      title: pr.title,
      body: pr.body,
      author: pr.user.login,
      branch: pr.head.ref,
    }));
  }

  private async fetchPRComments(repo: string, prNumber: number): Promise<PRComment[]> {
    const response = await axios.get(
      `${this.githubApiUrl}/repos/${repo}/issues/${prNumber}/comments`,
      { headers: this.authHeaders }
    );
    
    return response.data.map((comment: any) => ({
      id: comment.id,
      body: comment.body,
      author: comment.user.login,
      created_at: comment.created_at,
    }));
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
