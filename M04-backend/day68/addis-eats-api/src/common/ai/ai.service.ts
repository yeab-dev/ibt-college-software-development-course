export const AI = Symbol('AI');

export interface AiRequest {
  system: string;
  user: string;
}

export interface AiResponse {
  text: string;
  promptTokens: number;
  completionTokens: number;
}

export interface AiService {
  complete(input: AiRequest): Promise<AiResponse>;
}
