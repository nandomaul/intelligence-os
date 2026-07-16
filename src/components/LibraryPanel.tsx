import { useMemo, useState, type CSSProperties } from 'react';
import {
  Archive,
  ChevronDown,
  ChevronRight,
  Folder,
  MoreHorizontal,
  PanelLeftClose,
  Pin,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { Conversation, Project } from '../types';

type PanelType = 'library' | 'search' | 'pinned' | null;

interface LibraryPanelProps {
  panel: PanelType;
  projects: Project[];
  conversations: Conversation[];
  activeConversationId: string;
  onClose: () => void;
  onNewChat: (projectId?: string) => void;
  onSelectConversation: (conversationId: string) => void;
  onTogglePinned: (conversationId: string) => void;
  onArchiveConversation: (conversationId: string) => void;
  onDeleteConversation: (conversationId: string) => void;
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.max(1, Math.floor(diff / 60_000));
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export function LibraryPanel({
  panel,
  projects,
  conversations,
  activeConversationId,
  onClose,
  onNewChat,
  onSelectConversation,
  onTogglePinned,
  onArchiveConversation,
  onDeleteConversation,
}: LibraryPanelProps) {
  const [query, setQuery] = useState('');
  const [expandedProjects, setExpandedProjects] = useState<string[]>(projects.map((project) => project.id));
  const [menuConversationId, setMenuConversationId] = useState<string | null>(null);

  const visibleConversations = useMemo(
    () => conversations.filter((conversation) => !conversation.archived),
    [conversations],
  );

  const pinned = useMemo(
    () => visibleConversations
      .filter((conversation) => conversation.pinned)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [visibleConversations],
  );

  const recent = useMemo(
    () => [...visibleConversations].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [visibleConversations],
  );

  const sortedProjects = useMemo(() => {
    const projectSignals = (project: Project) => {
      const projectConversations = project.conversationIds
        .map((id) => visibleConversations.find((item) => item.id === id))
        .filter((conversation): conversation is Conversation => Boolean(conversation));
      return {
        hasPinned: projectConversations.some((conversation) => conversation.pinned),
        latest: Math.max(0, ...projectConversations.map((conversation) => new Date(conversation.updatedAt).getTime())),
      };
    };

    return [...projects].sort((a, b) => {
      const signalA = projectSignals(a);
      const signalB = projectSignals(b);
      if (signalA.hasPinned !== signalB.hasPinned) return signalA.hasPinned ? -1 : 1;
      return signalB.latest - signalA.latest;
    });
  }, [projects, visibleConversations]);

  const searchResults = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return recent;
    return recent.filter((conversation) => {
      const project = projects.find((item) => item.id === conversation.projectId);
      return `${conversation.title} ${project?.name ?? ''}`.toLowerCase().includes(normalized);
    });
  }, [query, recent, projects]);

  const toggleProject = (projectId: string) => {
    setExpandedProjects((current) =>
      current.includes(projectId)
        ? current.filter((id) => id !== projectId)
        : [...current, projectId],
    );
  };

  const renderConversation = (conversation: Conversation) => {
    const active = conversation.id === activeConversationId;
    const menuOpen = menuConversationId === conversation.id;
    return (
      <div className={`conversation-item ${active ? 'is-active' : ''}`} key={conversation.id}>
        <button
          className="conversation-row"
          onClick={() => {
            onSelectConversation(conversation.id);
            setMenuConversationId(null);
          }}
        >
          <span className="conversation-row-title">{conversation.title}</span>
          {conversation.pinned && <Pin className="conversation-pin-indicator" size={13} fill="currentColor" />}
          {(conversation.unreadCount ?? 0) > 0 && (
            <motion.span
              className="conversation-unread"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
            >
              {conversation.unreadCount}
            </motion.span>
          )}
          <span className="conversation-row-meta">{relativeTime(conversation.updatedAt)}</span>
        </button>

        <button
          className="conversation-more"
          aria-label={`More options for ${conversation.title}`}
          onClick={(event) => {
            event.stopPropagation();
            setMenuConversationId(menuOpen ? null : conversation.id);
          }}
        >
          <MoreHorizontal size={15} />
        </button>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              className="conversation-menu"
              initial={{ opacity: 0, y: -5, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.97 }}
            >
              <button
                onClick={() => {
                  onTogglePinned(conversation.id);
                  setMenuConversationId(null);
                }}
              >
                <Pin size={14} /> {conversation.pinned ? 'Unpin' : 'Pin'}
              </button>
              <button
                onClick={() => {
                  onArchiveConversation(conversation.id);
                  setMenuConversationId(null);
                }}
              >
                <Archive size={14} /> Archive
              </button>
              <button
                className="is-danger"
                onClick={() => {
                  if (window.confirm(`Delete “${conversation.title}”?`)) {
                    onDeleteConversation(conversation.id);
                  }
                  setMenuConversationId(null);
                }}
              >
                <Trash2 size={14} /> Delete
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <aside className={`library-panel ${panel ? 'is-open' : ''}`} aria-hidden={!panel}>
      <header className="panel-header">
        <div>
          <span className="eyebrow">Intelligence OS</span>
          <h2>{panel === 'search' ? 'Search' : panel === 'pinned' ? 'Pinned' : 'Workspace'}</h2>
        </div>
        <button className="icon-button" onClick={onClose} aria-label="Close panel">
          <PanelLeftClose size={18} />
        </button>
      </header>

      <button className="new-chat-button" onClick={() => onNewChat()}>
        <Plus size={17} />
        New chat
      </button>

      {(panel === 'search' || panel === 'library') && (
        <label className="panel-search">
          <Search size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search conversations"
            autoFocus={panel === 'search'}
          />
          {query && (
            <button aria-label="Clear search" onClick={() => setQuery('')}>
              ×
            </button>
          )}
        </label>
      )}

      <div className="panel-scroll" onScroll={() => setMenuConversationId(null)}>
        {panel === 'library' && !query && (
          <>
            <section className="panel-section">
              <div className="section-label-row">
                <span>Projects</span>
                <button aria-label="Create a project chat" onClick={() => onNewChat()}>
                  <Plus size={14} />
                </button>
              </div>

              <div className="project-list">
                {sortedProjects.map((project) => {
                  const expanded = expandedProjects.includes(project.id);
                  const projectConversations = project.conversationIds
                    .map((id) => visibleConversations.find((conversation) => conversation.id === id))
                    .filter((conversation): conversation is Conversation => Boolean(conversation))
                    .sort((a, b) => {
                      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
                      return b.updatedAt.localeCompare(a.updatedAt);
                    });
                  const projectUnread = projectConversations.reduce(
                    (sum, conversation) => sum + (conversation.unreadCount ?? 0),
                    0,
                  );

                  return (
                    <motion.div layout className="project-group" key={project.id}>
                      <button className="project-row" onClick={() => toggleProject(project.id)}>
                        <span className="project-icon" style={{ '--project-accent': project.accent } as CSSProperties}>
                          <Folder size={15} />
                        </span>
                        <span className="project-name">{project.name}</span>
                        {projectUnread > 0 ? (
                          <span className="project-unread">{projectUnread}</span>
                        ) : (
                          <span className="project-count">{projectConversations.length}</span>
                        )}
                        {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                      </button>

                      <AnimatePresence initial={false}>
                        {expanded && (
                          <motion.div
                            className="project-conversations"
                            initial={{ opacity: 0, height: 0, scaleY: 0.92, filter: 'blur(6px)' }}
                            animate={{ opacity: 1, height: 'auto', scaleY: 1, filter: 'blur(0px)' }}
                            exit={{ opacity: 0, height: 0, scaleY: 0.94, filter: 'blur(5px)' }}
                            transition={{ type: 'spring', stiffness: 360, damping: 34, mass: 0.78 }}
                            style={{ transformOrigin: 'top' }}
                          >
                            {projectConversations.map(renderConversation)}
                            <button className="subchat-button" onClick={() => onNewChat(project.id)}>
                              <Plus size={13} /> New sub-chat
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </div>
            </section>

            <section className="panel-section">
              <div className="section-label-row"><span>Pinned</span></div>
              <div className="conversation-list">
                {pinned.length ? pinned.map(renderConversation) : <p className="empty-panel-copy">No pinned chats.</p>}
              </div>
            </section>

            <section className="panel-section">
              <div className="section-label-row"><span>Recent</span></div>
              <div className="conversation-list">{recent.slice(0, 8).map(renderConversation)}</div>
            </section>
          </>
        )}

        {(panel === 'search' || query) && (
          <section className="panel-section panel-section-results">
            <div className="section-label-row">
              <span>{query ? `${searchResults.length} results` : 'All conversations'}</span>
            </div>
            <div className="conversation-list">
              {searchResults.length ? searchResults.map(renderConversation) : <p className="empty-panel-copy">No matching conversation.</p>}
            </div>
          </section>
        )}

        {panel === 'pinned' && (
          <section className="panel-section panel-section-results">
            <div className="section-label-row"><span>{pinned.length} pinned chats</span></div>
            <div className="conversation-list">
              {pinned.length ? pinned.map(renderConversation) : <p className="empty-panel-copy">Pin important conversations to keep them here.</p>}
            </div>
          </section>
        )}
      </div>
    </aside>
  );
}
