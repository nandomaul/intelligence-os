import type { AttachmentItem, IntelligenceMode } from '../types';

interface GenerateReplyInput {
  message: string;
  mode: IntelligenceMode;
  projectName?: string;
  attachments: AttachmentItem[];
}

const apiUrl = import.meta.env.VITE_AI_API_URL as string | undefined;

function localReply({ message, mode, projectName, attachments }: GenerateReplyInput): string {
  const normalized = message.toLowerCase();
  const context = projectName ? ` inside ${projectName}` : '';
  const attachmentNote = attachments.length
    ? ` I used ${attachments.length} temporary context item${attachments.length > 1 ? 's' : ''} for this request. The original file is not stored; only an approved text understanding can be promoted into project memory.`
    : '';

  if (normalized.includes('map') || normalized.includes('restoran') || normalized.includes('location')) {
    return `I can treat this as a location-based opportunity search${context}. In the production integration, this request would call a Places search tool, rank the returned businesses, and open an interactive map in the canvas above the conversation.${attachmentNote}`;
  }

  if (normalized.includes('api') || normalized.includes('llm') || normalized.includes('integr')) {
    return `The clean architecture is: chat request → approved tool call → server-side API connector → structured result → project memory. API keys stay outside the browser, and every important result keeps its source, timestamp, and confidence.${attachmentNote}`;
  }

  if (mode === 'opportunity') {
    return `I reviewed this as an opportunity question${context}. The strongest next move is to validate demand, accessibility, and expected value before committing execution. I would keep the opportunity active but label assumptions that still need evidence.${attachmentNote}`;
  }

  if (mode === 'development') {
    return `I reviewed this as a development task${context}. The safest implementation is to isolate the UI component, preserve state behavior, test desktop and mobile independently, then run typecheck and production build before merging.${attachmentNote}`;
  }

  if (mode === 'system') {
    return `I reviewed the system context${context}. Memory, data connectors, model access, and external actions should remain separate modules so one integration can fail without breaking the whole workspace.${attachmentNote}`;
  }

  if (mode === 'workspace') {
    return `I connected this to the active workspace${context}. I would convert the discussion into a clear objective, current status, decision history, and one next action instead of creating another large dashboard.${attachmentNote}`;
  }

  return `I understand. I would first turn this into a clear decision: what changed, why it matters, what evidence we have, and the smallest valuable next action. From there, the right workspace can appear without forcing you to leave the chat.${attachmentNote}`;
}

export async function generateReply(input: GenerateReplyInput): Promise<string> {
  if (!apiUrl) {
    await new Promise((resolve) => window.setTimeout(resolve, 900));
    return localReply(input);
  }

  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      throw new Error(`AI request failed with status ${response.status}`);
    }

    const data = (await response.json()) as { text?: string; message?: string };
    return data.text ?? data.message ?? localReply(input);
  } catch (error) {
    console.error(error);
    return `${localReply(input)} The configured API endpoint could not be reached, so this response used the local fallback engine.`;
  }
}
