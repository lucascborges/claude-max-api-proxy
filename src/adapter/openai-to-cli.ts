/**
 * Converts OpenAI chat request format to Claude CLI input
 */

import type { OpenAIChatRequest } from "../types/openai.js";

/** Model identifier passed to Claude CLI --model flag */
export type ClaudeModel = string;

export interface CliInput {
  prompt: string;
  model: ClaudeModel;
  sessionId?: string;
}

/**
 * Maps incoming model IDs to Claude CLI model identifiers.
 * The CLI accepts both short names (e.g. "opus") and full IDs (e.g. "claude-opus-4-6").
 */
const MODEL_MAP: Record<string, ClaudeModel> = {
  // === Claude 4.5/4.6 Family ===
  "claude-opus-4-6":    "claude-opus-4-6",
  "claude-opus-4-5":    "claude-opus-4-5",
  "claude-sonnet-4-5":  "claude-sonnet-4-5",
  "claude-haiku-4-5":   "claude-haiku-4-5",

  // === Claude 4 Family ===
  "claude-opus-4-1":    "claude-opus-4-1",
  "claude-opus-4":      "claude-opus-4",
  "claude-sonnet-4":    "claude-sonnet-4",

  // === Claude 3.7 ===
  "claude-3-7-sonnet":  "claude-3-7-sonnet",

  // === Claude 3.5 Family ===
  "claude-3-5-sonnet-v2": "claude-3-5-sonnet-20241022",
  "claude-3-5-sonnet":   "claude-3-5-sonnet-20240620",
  "claude-3-5-haiku":    "claude-3-5-haiku",

  // === Claude 3 Family (Legacy) ===
  "claude-3-opus":  "claude-3-opus",
  "claude-3-haiku": "claude-3-haiku",

  // Short aliases
  "opus":    "claude-opus-4-6",
  "sonnet":  "claude-sonnet-4-5",
  "haiku":   "claude-haiku-4-5",
};

/**
 * Extract Claude model identifier from request model string
 */
export function extractModel(model: string): ClaudeModel {
  // Strip provider prefix if present
  const stripped = model.replace(/^(claude-code-cli|openai)\//, "");

  // Try direct lookup
  if (MODEL_MAP[stripped]) {
    return MODEL_MAP[stripped];
  }

  // If it already looks like a valid Claude model ID, pass it through
  if (stripped.startsWith("claude-")) {
    return stripped;
  }

  // Default to latest opus
  return "claude-opus-4-6";
}

/**
 * Convert OpenAI messages array to a single prompt string for Claude CLI
 *
 * Claude Code CLI in --print mode expects a single prompt, not a conversation.
 * We format the messages into a readable format that preserves context.
 */
export function messagesToPrompt(messages: OpenAIChatRequest["messages"]): string {
  const parts: string[] = [];

  for (const msg of messages) {
    switch (msg.role) {
      case "system":
        // System messages become context instructions
        parts.push(`<system>\n${msg.content}\n</system>\n`);
        break;

      case "user":
        // User messages are the main prompt
        parts.push(msg.content);
        break;

      case "assistant":
        // Previous assistant responses for context
        parts.push(`<previous_response>\n${msg.content}\n</previous_response>\n`);
        break;
    }
  }

  return parts.join("\n").trim();
}

/**
 * Convert OpenAI chat request to CLI input format
 */
export function openaiToCli(request: OpenAIChatRequest): CliInput {
  return {
    prompt: messagesToPrompt(request.messages),
    model: extractModel(request.model),
    sessionId: request.user, // Use OpenAI's user field for session mapping
  };
}
