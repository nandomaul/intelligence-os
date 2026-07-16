import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArrowRight,
  Check,
  ChevronRight,
  Clock3,
  Copy,
  MoreHorizontal,
  Pin,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { dailyUpdates } from '../data/seed';
import type { Conversation, Project, ToolId } from '../types';
import { AdaptiveCanvas } from './AdaptiveCanvas';

interface ChatSurfaceProps {
  conversation: Conversation;
  project?: Project;
  userName: string;
  thinking: boolean;
  thinkingLabel: string;
  thinkingSeconds: number;
  canvasExpanded: boolean;
  activeTool: ToolId;
  scrollToBottomSignal: number;
  onToggleCanvas: () => void;
  onOpenFullView: (toolId: ToolId) => void;
  onAction: (actionId: string) => void;
  onSaveAsProject: () => void;
  onTogglePinned: () => void;
  onArchive: () => void;
  onDelete: () => void;
}

const starterPrompts = [
  'Find a business opportunity around Bogor',
  'Review the current project progress',
  'Analyze a new product idea',
];


export function ChatSurface({
  conversation,
  project,
  userName,
  thinking,
  thinkingLabel,
  thinkingSeconds,
  canvasExpanded,
  activeTool,
  scrollToBottomSignal,
  onToggleCanvas,
  onOpenFullView,
  onAction,
  onSaveAsProject,
  onTogglePinned,
  onArchive,
  onDelete,
}: ChatSurfaceProps) {
  const [updatesOpen, setUpdatesOpen] = useState(false);
  const [conversationMenuOpen, setConversationMenuOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    const element = scrollRef.current;
    if (!element) return;
    window.requestAnimationFrame(() => {
      element.scrollTo({ top: element.scrollHeight, behavior });
    });
  };

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;

    const storageKey = `intos-chat-scroll:${conversation.id}`;
    const saved = window.sessionStorage.getItem(storageKey);
    const savedPosition = saved === null ? null : Number(saved);

    window.requestAnimationFrame(() => {
      element.scrollTo({
        top: Number.isFinite(savedPosition) && savedPosition !== null
          ? savedPosition
          : conversation.messages.length > 0
            ? element.scrollHeight
            : 0,
        behavior: 'auto',
      });
    });

    return () => {
      window.sessionStorage.setItem(storageKey, String(element.scrollTop));
    };
  }, [conversation.id]);

  useEffect(() => {
    if (scrollToBottomSignal > 0) scrollToBottom('smooth');
  }, [scrollToBottomSignal]);

  useEffect(() => {
    const closeMenu = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setConversationMenuOpen(false);
    };
    document.addEventListener('pointerdown', closeMenu);
    return () => document.removeEventListener('pointerdown', closeMenu);
  }, []);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const empty = conversation.messages.length === 0;

  const runAction = (actionId: string) => {
    onAction(actionId);
    scrollToBottom('smooth');
  };

  return (
    <div
      className="chat-scroll"
      ref={scrollRef}
      onScroll={(event) => {
        window.sessionStorage.setItem(`intos-chat-scroll:${conversation.id}`, String(event.currentTarget.scrollTop));
      }}
    >
      <div className={`chat-inner ${conversation.mode !== 'general' ? 'has-canvas' : ''}`}>
        <header className="conversation-toolbar">
          <div className="conversation-title-group">
            <span className="conversation-context">{project?.name ?? 'Personal intelligence'}</span>
            <h1>{conversation.title}</h1>
          </div>
          <div className="conversation-toolbar-actions">
            <button className={`toolbar-button ${conversation.pinned ? 'is-active' : ''}`} onClick={onTogglePinned}>
              <Pin size={15} fill={conversation.pinned ? 'currentColor' : 'none'} />
              <span>{conversation.pinned ? 'Pinned' : 'Pin'}</span>
            </button>
            <button className="toolbar-button" onClick={onSaveAsProject}>
              <Sparkles size={15} /> <span>{project ? 'Project memory' : 'Save as project'}</span>
            </button>
            <div className="conversation-more-wrap" ref={menuRef}>
              <button
                className={`icon-button ${conversationMenuOpen ? 'is-active' : ''}`}
                aria-label="More conversation actions"
                onClick={() => setConversationMenuOpen((current) => !current)}
              >
                <MoreHorizontal size={18} />
              </button>
              <AnimatePresence>
                {conversationMenuOpen && (
                  <motion.div
                    className="conversation-toolbar-menu"
                    initial={{ opacity: 0, y: -8, scale: 0.94, filter: 'blur(6px)' }}
                    animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, y: -5, scale: 0.96, filter: 'blur(4px)' }}
                    transition={{ type: 'spring', stiffness: 430, damping: 34, mass: 0.72 }}
                  >
                    <button onClick={() => { onTogglePinned(); setConversationMenuOpen(false); }}>
                      <Pin size={15} /> {conversation.pinned ? 'Unpin conversation' : 'Pin conversation'}
                    </button>
                    <button onClick={() => { onArchive(); setConversationMenuOpen(false); }}>
                      <Archive size={15} /> Archive conversation
                    </button>
                    <button
                      className="is-danger"
                      onClick={() => {
                        if (window.confirm(`Delete “${conversation.title}”?`)) onDelete();
                        setConversationMenuOpen(false);
                      }}
                    >
                      <Trash2 size={15} /> Delete conversation
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {empty && (
          <section className="empty-chat-state">
            <div className="greeting-media" onContextMenu={(event) => event.preventDefault()}>
              <span className="greeting-media-fallback"><Sparkles size={20} /></span>
              <video
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                poster="/assets/brand/logo.png"
                aria-hidden="true"
                onCanPlay={(event) => {
                  const fallback = event.currentTarget.previousElementSibling as HTMLElement | null;
                  if (fallback) fallback.style.opacity = '0';
                }}
              >
                <source src="/assets/brand/hero-loop.webm" type="video/webm" />
                <source src="/assets/brand/hero-loop.mp4" type="video/mp4" />
              </video>
            </div>
            <h2>{greeting}, {userName}.</h2>
            <div className="daily-highlight-wrap">
              <button className="daily-highlight" onClick={() => setUpdatesOpen((current) => !current)}>
                <span>Today</span>
                <strong>{dailyUpdates.length} updates may need your attention</strong>
                <ChevronRight size={15} />
              </button>
              {updatesOpen && (
                <div className="updates-popover">
                  <div className="updates-popover-header">
                    <div><span className="eyebrow">Today</span><strong>Intelligence updates</strong></div>
                    <button className="icon-button" onClick={() => setUpdatesOpen(false)} aria-label="Close updates">×</button>
                  </div>
                  {dailyUpdates.map((update) => (
                    <button key={update.id} className="update-row" onClick={() => runAction(update.id)}>
                      <span className={`update-dot ${update.type}`} />
                      <span><strong>{update.title}</strong><small>{update.detail}</small></span>
                      <ArrowRight size={14} />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <p className="empty-lead">What do you want to explore, decide, or build today?</p>
            <div className="starter-prompts">
              {starterPrompts.map((prompt) => (
                <button key={prompt} onClick={() => runAction(`prompt:${prompt}`)}>
                  <span>{prompt}</span>
                  <ArrowRight size={15} />
                </button>
              ))}
            </div>
          </section>
        )}

        {!empty && (
          <div className="message-list">
            {conversation.messages.map((message) => (
              <article className={`message-row ${message.role}`} key={message.id}>
                <div className="message-content-wrap">
                  <div className="message-bubble">
                    <p>{message.content}</p>
                  </div>
                  {message.actions?.length ? (
                    <div className="message-actions">
                      {message.actions.map((action) => (
                        <button
                          key={action.id}
                          className={action.kind === 'primary' ? 'message-action-primary' : 'message-action-secondary'}
                          onClick={() => runAction(action.id)}
                        >
                          {action.label}
                          <ArrowRight size={13} />
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {message.role === 'assistant' && (
                    <div className="message-utility-actions">
                      <button aria-label="Copy response" onClick={() => navigator.clipboard?.writeText(message.content)}><Copy size={14} /></button>
                      <button aria-label="Mark useful"><Check size={14} /></button>
                      <button aria-label="Regenerate response"><RotateCcw size={14} /></button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        <AdaptiveCanvas
          activeTool={activeTool}
          expanded={canvasExpanded}
          project={project}
          onToggle={() => {
            onToggleCanvas();
            scrollToBottom('smooth');
          }}
          onOpenFullView={onOpenFullView}
        />

        {thinking && (
          <div className="thinking-row" aria-live="polite">
            <div className="thinking-orb"><span /><span /><span /></div>
            <div>
              <strong>{thinkingLabel}</strong>
              <span><Clock3 size={13} /> {thinkingSeconds} sec</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
