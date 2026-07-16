export type IntelligenceMode =
  | 'general'
  | 'opportunity'
  | 'development'
  | 'workspace'
  | 'system';

export type ToolId =
  | 'ask-anything'
  | 'new-analysis'
  | 'daily-update'
  | 'search-chat'
  | 'upload-source'
  | 'opportunity-board'
  | 'deep-analysis'
  | 'strategy'
  | 'finance'
  | 'marketing'
  | 'calendar'
  | 'memory'
  | 'maps'
  | 'agent-lab'
  | 'training-progress'
  | 'findings'
  | 'evaluation'
  | 'versions'
  | 'promotion-gate'
  | 'projects'
  | 'sub-chats'
  | 'decision-room'
  | 'shared-memory'
  | 'tasks'
  | 'data-sources'
  | 'api-ai'
  | 'integrations'
  | 'usage'
  | 'settings'
  | 'trash';

export type MessageRole = 'user' | 'assistant';

export interface MessageAction {
  id: string;
  label: string;
  kind: 'primary' | 'secondary';
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  actions?: MessageAction[];
}

export interface Conversation {
  id: string;
  title: string;
  projectId?: string;
  pinned: boolean;
  archived?: boolean;
  unreadCount?: number;
  mode: IntelligenceMode;
  activeTool: ToolId;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface ProjectMemory {
  goal: string;
  currentFocus: string;
  lastDecision: string;
  nextAction: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  accent: string;
  conversationIds: string[];
  memory: ProjectMemory;
}

export interface DailyUpdate {
  id: string;
  title: string;
  detail: string;
  type: 'opportunity' | 'decision' | 'system';
}

export interface AttachmentItem {
  id: string;
  name: string;
  type: 'file' | 'image' | 'link' | 'memory' | 'location';
  size?: number;
}

export interface UserPreferences {
  name: string;
  plan: string;
  memoryEnabled: boolean;
  compactMode: boolean;
}

export interface IntelligenceState {
  projects: Project[];
  conversations: Conversation[];
  activeConversationId: string;
  activeMode: IntelligenceMode;
  activeTool: ToolId;
  canvasExpanded: boolean;
  preferences: UserPreferences;
}
