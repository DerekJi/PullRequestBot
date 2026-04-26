/**
 * CopilotClient - HTTP client for askCopilot extension
 */

import axios from 'axios';

export interface HealthResponse {
  status: string;
  workspace: {
    path: string;
    name: string;
  };
  port: number;
}

export interface EvaluationRequest {
  pr_number: number;
  pr_title: string;
  pr_body: string;
  pr_author: string;
  comment_author: string;
  comment_body: string;
  repository: string;
}

export interface EvaluationResponse {
  is_actionable: boolean;
  action_type: string;
  confidence: number;
  reason: string;
  suggested_changes: string;
  risk_level: string;
  safety_concerns: string[];
  requires_manual_review: boolean;
}

export class CopilotClient {
  private baseUrl: string;
  private maxRetries: number = 3;
  private retryDelay: number = 1000;

  constructor(host: string, port: number) {
    this.baseUrl = `http://${host}:${port}`;
  }

  async getHealth(): Promise<HealthResponse> {
    try {
      const response = await axios.get<HealthResponse>(`${this.baseUrl}/health`);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to connect to askCopilot: ${error}`);
    }
  }

  async evaluate(request: EvaluationRequest): Promise<EvaluationResponse> {
    return this.retry(async () => {
      const response = await axios.post<EvaluationResponse>(
        `${this.baseUrl}/evaluate`,
        request
      );
      return response.data;
    });
  }

  async generateImplementation(
    commentBody: string,
    evaluation: EvaluationResponse,
    prTitle: string,
    prBranch: string
  ): Promise<string> {
    return this.retry(async () => {
      const response = await axios.post<{ implementation: string }>(
        `${this.baseUrl}/generate-implementation`,
        {
          comment_body: commentBody,
          evaluation,
          pr_title: prTitle,
          pr_branch: prBranch,
        }
      );
      return response.data.implementation;
    });
  }

  private async retry<T>(fn: () => Promise<T>): Promise<T> {
    let lastError: Error;
    
    for (let i = 0; i < this.maxRetries; i++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        
        if (i < this.maxRetries - 1) {
          console.warn(`Retry ${i + 1}/${this.maxRetries - 1} after ${this.retryDelay}ms`);
          await new Promise(resolve => setTimeout(resolve, this.retryDelay));
        }
      }
    }
    
    throw lastError!;
  }
}
