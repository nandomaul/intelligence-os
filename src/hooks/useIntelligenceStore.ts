import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_TOOL_BY_MODE, TOOL_BY_ID } from '../data/toolCatalog';
import { initialState } from '../data/seed';
import type {
  ChatMessage,
  Conversation,
  IntelligenceMode,
  IntelligenceState,
  Project,
  ToolId,
  UserPreferences,
} from '../types';

const STORAGE_KEY = 'intelligence-os-chat-first-v6';

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeConversation(conversation: Conversation): Conversation {
  return {
    ...conversation,
    activeTool: conversation.activeTool ?? DEFAULT_TOOL_BY_MODE[conversation.mode],
    archived: conversation.archived ?? false,
    unreadCount: conversation.unreadCount ?? 0,
  };
}

function normalizeState(parsed: IntelligenceState): IntelligenceState {
  const conversations = parsed.conversations.map(normalizeConversation);
  const activeConversation = conversations.find(
    (conversation) => conversation.id === parsed.activeConversationId && !conversation.archived,
  ) ?? conversations.find((conversation) => !conversation.archived) ?? conversations[0];

  return {
    ...parsed,
    conversations,
    activeConversationId: activeConversation?.id ?? parsed.activeConversationId,
    activeMode: activeConversation?.mode ?? 'general',
    activeTool: activeConversation?.activeTool ?? 'ask-anything',
  };
}

function loadState(): IntelligenceState {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return normalizeState(initialState);
    const parsed = JSON.parse(saved) as IntelligenceState;
    if (!parsed.conversations?.length || !parsed.projects) return normalizeState(initialState);
    return normalizeState(parsed);
  } catch {
    return normalizeState(initialState);
  }
}

function createBlankConversation(): Conversation {
  return {
    id: uid('chat'),
    title: 'New intelligence session',
    pinned: false,
    archived: false,
    unreadCount: 0,
    mode: 'general',
    activeTool: 'ask-anything',
    updatedAt: new Date().toISOString(),
    messages: [],
  };
}

export function useIntelligenceStore() {
  const [state, setState] = useState<IntelligenceState>(loadState);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const activeConversation = useMemo(
    () =>
      state.conversations.find((conversation) => conversation.id === state.activeConversationId) ??
      state.conversations.find((conversation) => !conversation.archived) ??
      state.conversations[0],
    [state.activeConversationId, state.conversations],
  );

  const activeProject = useMemo(
    () => state.projects.find((project) => project.id === activeConversation?.projectId),
    [activeConversation?.projectId, state.projects],
  );

  const selectConversation = useCallback((conversationId: string) => {
    setState((current) => {
      const target = current.conversations.find((conversation) => conversation.id === conversationId);
      if (!target || target.archived) return current;
      return {
        ...current,
        activeConversationId: target.id,
        activeMode: target.mode,
        activeTool: target.activeTool,
        conversations: current.conversations.map((conversation) =>
          conversation.id === target.id ? { ...conversation, unreadCount: 0 } : conversation,
        ),
      };
    });
  }, []);

  const createConversation = useCallback(
    (
      projectId?: string,
      title = 'New intelligence session',
      mode: IntelligenceMode = 'general',
      activeTool: ToolId = DEFAULT_TOOL_BY_MODE[mode],
    ) => {
      const conversation: Conversation = {
        id: uid('chat'),
        title,
        projectId,
        pinned: false,
        archived: false,
        unreadCount: 0,
        mode,
        activeTool,
        updatedAt: new Date().toISOString(),
        messages: [],
      };

      setState((current) => {
        const projects = projectId
          ? current.projects
              .map((project) =>
                project.id === projectId
                  ? { ...project, conversationIds: [conversation.id, ...project.conversationIds] }
                  : project,
              )
              .sort((a, b) => (a.id === projectId ? -1 : b.id === projectId ? 1 : 0))
          : current.projects;

        return {
          ...current,
          conversations: [conversation, ...current.conversations],
          activeConversationId: conversation.id,
          activeMode: mode,
          activeTool,
          projects,
        };
      });

      return conversation.id;
    },
    [],
  );

  const addMessage = useCallback((conversationId: string, message: ChatMessage) => {
    setState((current) => {
      const now = new Date().toISOString();
      let targetProjectId: string | undefined;

      const updatedConversations = current.conversations.map((conversation) => {
        if (conversation.id !== conversationId) return conversation;
        targetProjectId = conversation.projectId;
        const isBackgroundReply =
          message.role === 'assistant' && current.activeConversationId !== conversationId;
        return {
          ...conversation,
          title:
            conversation.messages.length === 0 && message.role === 'user'
              ? message.content.slice(0, 52) || conversation.title
              : conversation.title,
          updatedAt: now,
          unreadCount: isBackgroundReply ? (conversation.unreadCount ?? 0) + 1 : conversation.unreadCount ?? 0,
          messages: [...conversation.messages, message],
        };
      });

      const conversations = [
        ...updatedConversations.filter((conversation) => conversation.id === conversationId),
        ...updatedConversations.filter((conversation) => conversation.id !== conversationId),
      ];

      let projects = current.projects;
      if (targetProjectId) {
        projects = current.projects
          .map((project) =>
            project.id === targetProjectId
              ? {
                  ...project,
                  conversationIds: [
                    conversationId,
                    ...project.conversationIds.filter((id) => id !== conversationId),
                  ],
                }
              : project,
          )
          .sort((a, b) => (a.id === targetProjectId ? -1 : b.id === targetProjectId ? 1 : 0));
      }

      return { ...current, conversations, projects };
    });
  }, []);

  const setTool = useCallback((toolId: ToolId) => {
    const tool = TOOL_BY_ID[toolId];
    setState((current) => ({
      ...current,
      activeMode: tool.mode,
      activeTool: toolId,
      canvasExpanded: toolId === 'ask-anything' ? current.canvasExpanded : true,
      conversations: current.conversations.map((conversation) =>
        conversation.id === current.activeConversationId
          ? { ...conversation, mode: tool.mode, activeTool: toolId }
          : conversation,
      ),
    }));
  }, []);

  const setMode = useCallback((mode: IntelligenceMode) => {
    setTool(DEFAULT_TOOL_BY_MODE[mode]);
  }, [setTool]);

  const toggleCanvas = useCallback(() => {
    setState((current) => ({ ...current, canvasExpanded: !current.canvasExpanded }));
  }, []);

  const togglePinned = useCallback((conversationId: string) => {
    setState((current) => ({
      ...current,
      conversations: current.conversations.map((conversation) =>
        conversation.id === conversationId
          ? { ...conversation, pinned: !conversation.pinned }
          : conversation,
      ),
    }));
  }, []);

  const archiveConversation = useCallback((conversationId: string) => {
    setState((current) => {
      const target = current.conversations.find((conversation) => conversation.id === conversationId);
      if (!target) return current;
      const conversations = current.conversations.map((conversation) =>
        conversation.id === conversationId
          ? { ...conversation, archived: true, unreadCount: 0 }
          : conversation,
      );
      if (current.activeConversationId !== conversationId) return { ...current, conversations };
      const fallback = conversations.find((conversation) => !conversation.archived);
      if (fallback) {
        return {
          ...current,
          conversations,
          activeConversationId: fallback.id,
          activeMode: fallback.mode,
          activeTool: fallback.activeTool,
        };
      }
      const blank = createBlankConversation();
      return {
        ...current,
        conversations: [blank, ...conversations],
        activeConversationId: blank.id,
        activeMode: blank.mode,
        activeTool: blank.activeTool,
      };
    });
  }, []);

  const deleteConversation = useCallback((conversationId: string) => {
    setState((current) => {
      const remaining = current.conversations.filter((conversation) => conversation.id !== conversationId);
      const projects = current.projects.map((project) => ({
        ...project,
        conversationIds: project.conversationIds.filter((id) => id !== conversationId),
      }));
      const usable = remaining.find((conversation) => !conversation.archived);
      if (current.activeConversationId !== conversationId) {
        return { ...current, conversations: remaining, projects };
      }
      if (usable) {
        return {
          ...current,
          conversations: remaining,
          projects,
          activeConversationId: usable.id,
          activeMode: usable.mode,
          activeTool: usable.activeTool,
        };
      }
      const blank = createBlankConversation();
      return {
        ...current,
        conversations: [blank, ...remaining],
        projects,
        activeConversationId: blank.id,
        activeMode: blank.mode,
        activeTool: blank.activeTool,
      };
    });
  }, []);

  const createProjectFromActive = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;

    setState((current) => {
      const active = current.conversations.find(
        (conversation) => conversation.id === current.activeConversationId,
      );
      if (!active) return current;

      if (active.projectId) {
        return {
          ...current,
          projects: current.projects.map((project) =>
            project.id === active.projectId ? { ...project, name: trimmed } : project,
          ),
        };
      }

      const projectId = uid('project');
      const project: Project = {
        id: projectId,
        name: trimmed,
        description: 'Created from an intelligence conversation.',
        accent: '#36a86b',
        conversationIds: [active.id],
        memory: {
          goal: 'Define the project objective.',
          currentFocus: active.title,
          lastDecision: 'This conversation was saved as a project.',
          nextAction: 'Continue the discussion and confirm the next valuable action.',
        },
      };

      return {
        ...current,
        projects: [project, ...current.projects],
        conversations: current.conversations.map((conversation) =>
          conversation.id === active.id ? { ...conversation, projectId } : conversation,
        ),
      };
    });
  }, []);

  const updatePreferences = useCallback((updates: Partial<UserPreferences>) => {
    setState((current) => ({
      ...current,
      preferences: { ...current.preferences, ...updates },
    }));
  }, []);

  const resetPrototype = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setState(normalizeState(initialState));
  }, []);

  return {
    state,
    activeConversation,
    activeProject,
    selectConversation,
    createConversation,
    addMessage,
    setMode,
    setTool,
    toggleCanvas,
    togglePinned,
    archiveConversation,
    deleteConversation,
    createProjectFromActive,
    updatePreferences,
    resetPrototype,
  };
}
