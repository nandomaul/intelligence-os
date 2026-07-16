import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  Bell,
  ChevronRight,
  CircleHelp,
  CreditCard,
  Database,
  LogOut,
  Menu,
  Moon,
  Palette,
  Settings,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import { ChatSurface } from './components/ChatSurface';
import { Composer } from './components/Composer';
import { IconRail } from './components/IconRail';
import { ExploreOverlay } from './components/ExploreOverlay';
import { FullView } from './components/FullView';
import { LibraryPanel } from './components/LibraryPanel';
import { useIntelligenceStore } from './hooks/useIntelligenceStore';
import { generateReply } from './services/ai';
import type { AttachmentItem, ChatMessage, ToolId } from './types';
import './styles.css';

type PanelType = 'library' | 'search' | 'pinned' | null;

type SettingsSection = 'account' | 'appearance' | 'memory' | 'integrations';

interface ToastState {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function App() {
  const {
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
  } = useIntelligenceStore();

  const [panel, setPanel] = useState<PanelType>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState<SettingsSection>('account');
  const [projectDialogOpen, setProjectDialogOpen] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [thinking, setThinking] = useState(false);
  const [thinkingLabel, setThinkingLabel] = useState('Thinking');
  const [thinkingSeconds, setThinkingSeconds] = useState(0);
  const [toast, setToastState] = useState<ToastState | null>(null);
  const setToast = (message: string, actionLabel?: string, onAction?: () => void) => {
    setToastState({ message, actionLabel, onAction });
  };
  const [exploreOpen, setExploreOpen] = useState(false);
  const [fullViewTool, setFullViewTool] = useState<ToolId | null>(null);
  const [scrollToBottomSignal, setScrollToBottomSignal] = useState(0);
  const requestRef = useRef(0);

  const initials = useMemo(
    () =>
      state.preferences.name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
    [state.preferences.name],
  );

  useEffect(() => {
    if (!thinking) {
      setThinkingSeconds(0);
      return;
    }
    const interval = window.setInterval(() => setThinkingSeconds((current) => current + 1), 1000);
    const stageOne = window.setTimeout(() => setThinkingLabel('Reading context'), 900);
    const stageTwo = window.setTimeout(() => setThinkingLabel('Building response'), 1900);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(stageOne);
      window.clearTimeout(stageTwo);
    };
  }, [thinking]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToastState(null), toast.actionLabel ? 5200 : 2600);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  if (!activeConversation) return null;

  const closePanelOnMobile = () => {
    if (window.matchMedia('(max-width: 900px)').matches) setPanel(null);
  };

  const requestScrollToBottom = () => {
    setScrollToBottomSignal((current) => current + 1);
  };

  const newChat = (projectId?: string) => {
    createConversation(projectId);
    closePanelOnMobile();
    setProfileOpen(false);
    setAttachments([]);
    setFullViewTool(null);
    setExploreOpen(false);
  };

  const sendMessage = async (content: string) => {
    if (thinking) return;
    const conversationId = activeConversation.id;
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;

    const userMessage: ChatMessage = {
      id: uid('message'),
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
    };

    addMessage(conversationId, userMessage);
    window.requestAnimationFrame(requestScrollToBottom);
    setThinking(true);
    setThinkingLabel('Thinking');

    const currentAttachments = attachments;
    setAttachments([]);

    const text = await generateReply({
      message: content,
      mode: activeConversation.mode,
      projectName: activeProject?.name,
      attachments: currentAttachments,
    });

    if (requestRef.current !== requestId) return;

    const assistantMessage: ChatMessage = {
      id: uid('message'),
      role: 'assistant',
      content: text,
      createdAt: new Date().toISOString(),
      actions: activeConversation.mode === 'general'
        ? [
            { id: 'save-project', label: 'Save as project', kind: 'primary' },
            { id: 'open-workspace', label: 'Open workspace', kind: 'secondary' },
          ]
        : [
            { id: 'continue-analysis', label: 'Continue analysis', kind: 'primary' },
            { id: 'save-memory', label: 'Save to memory', kind: 'secondary' },
          ],
    };

    addMessage(conversationId, assistantMessage);
    setThinking(false);
    setThinkingLabel('Thinking');
  };

  const stopResponse = () => {
    requestRef.current += 1;
    setThinking(false);
    setThinkingLabel('Stopped');
    setToast('Response stopped.');
  };

  const handleAction = (actionId: string) => {
    if (actionId.startsWith('prompt:')) {
      void sendMessage(actionId.replace('prompt:', ''));
      return;
    }

    if (actionId === 'save-project') {
      setProjectName(activeConversation.title === 'New intelligence session' ? '' : activeConversation.title);
      setProjectDialogOpen(true);
      return;
    }

    if (actionId === 'open-workspace' || actionId === 'review-ui') {
      setMode('workspace');
      setToast('Workspace context opened above the chat.');
      return;
    }

    if (actionId === 'analyze-target' || actionId === 'update-1') {
      setMode('opportunity');
      setToast('Opportunity context opened.');
      return;
    }

    if (actionId === 'update-3') {
      setMode('system');
      setToast('System context opened.');
      return;
    }

    if (actionId === 'open-memory' || actionId === 'save-memory' || actionId === 'update-2') {
      setProjectDialogOpen(true);
      return;
    }

    if (actionId === 'build-approach' || actionId === 'continue-analysis') {
      void sendMessage('Continue this analysis and give me the clearest next action.');
      return;
    }

    setToast('Action connected to the current conversation.');
  };

  const confirmProject = () => {
    if (activeProject) {
      setProjectDialogOpen(false);
      return;
    }
    if (!projectName.trim()) return;
    const savedName = projectName.trim();
    createProjectFromActive(savedName);
    setProjectDialogOpen(false);
    setToast(`Saved as project “${savedName}”.`, 'View here', () => {
      setTool('projects');
      setFullViewTool('projects');
      setToastState(null);
    });
  };

  const openSettings = (section: SettingsSection = 'account') => {
    setSettingsSection(section);
    setSettingsOpen(true);
    setProfileOpen(false);
  };

  return (
    <div className={`app-shell ${panel ? 'panel-open' : ''} ${state.preferences.compactMode ? 'compact-mode' : ''}`}>
      <IconRail
        activePanel={panel}
        exploreActive={exploreOpen}
        onPanelChange={(next) => {
          setExploreOpen(false);
          setPanel(next);
          setProfileOpen(false);
        }}
        onExplore={() => {
          setExploreOpen((current) => !current);
          setPanel(null);
          setProfileOpen(false);
        }}
        onNewChat={() => newChat()}
        onProfile={() => {
          setExploreOpen(false);
          setPanel(null);
          setProfileOpen((current) => !current);
        }}
        userInitials={initials}
      />

      <LibraryPanel
        panel={panel}
        projects={state.projects}
        conversations={state.conversations}
        activeConversationId={activeConversation.id}
        onClose={() => setPanel(null)}
        onNewChat={newChat}
        onSelectConversation={(id) => {
          selectConversation(id);
          closePanelOnMobile();
          setAttachments([]);
        }}
        onTogglePinned={togglePinned}
        onArchiveConversation={archiveConversation}
        onDeleteConversation={deleteConversation}
      />

      <main className="main-stage">
        <header className="mobile-topbar">
          <button className="icon-button" onClick={() => setPanel('library')} aria-label="Open navigation">
            <Menu size={20} />
          </button>
          <div className="mobile-brand">
            <span className="mobile-brand-fallback"><Sparkles size={16} /></span>
            <img src="/assets/brand/logo.png" alt="" onLoad={(event) => { const fallback = event.currentTarget.previousElementSibling as HTMLElement | null; if (fallback) fallback.style.opacity = '0'; }} onError={(event) => { event.currentTarget.style.display = 'none'; }} />
            <strong>Intelligence</strong>
          </div>
          <button className="mobile-avatar" onClick={() => setProfileOpen((current) => !current)}>
            <span>{initials}</span>
            <img src="/assets/profile/avatar.png" alt="Profile" onError={(event) => { event.currentTarget.style.display = 'none'; }} />
          </button>
        </header>

        <AnimatePresence mode="wait" initial={false}>
          {fullViewTool ? (
            <FullView
              key="full-view"
              activeTool={fullViewTool}
              project={activeProject}
              onBack={() => setFullViewTool(null)}
              onToolChange={(toolId) => {
                setTool(toolId);
                setFullViewTool(toolId);
              }}
            />
          ) : (
            <div className="chat-mode-stage" key="chat-view">
              <ChatSurface
                conversation={activeConversation}
                project={activeProject}
                userName={state.preferences.name}
                thinking={thinking}
                thinkingLabel={thinkingLabel}
                thinkingSeconds={thinkingSeconds}
                canvasExpanded={state.canvasExpanded}
                activeTool={activeConversation.activeTool}
                onToggleCanvas={toggleCanvas}
                onOpenFullView={(toolId) => setFullViewTool(toolId)}
                onAction={handleAction}
                onSaveAsProject={() => {
                  setProjectName(activeConversation.title === 'New intelligence session' ? '' : activeConversation.title);
                  setProjectDialogOpen(true);
                }}
                onTogglePinned={() => togglePinned(activeConversation.id)}
                onArchive={() => archiveConversation(activeConversation.id)}
                onDelete={() => deleteConversation(activeConversation.id)}
                scrollToBottomSignal={scrollToBottomSignal}
              />

              <Composer
                mode={activeConversation.mode}
                activeTool={activeConversation.activeTool}
                projectName={activeProject?.name}
                attachments={attachments}
                thinking={thinking}
                onToolChange={setTool}
                onAttachmentsChange={setAttachments}
                onSend={(message) => void sendMessage(message)}
                onStop={stopResponse}
                onOpenFullView={(toolId) => setFullViewTool(toolId)}
                onRequestScrollToBottom={requestScrollToBottom}
              />
            </div>
          )}
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {exploreOpen && (
          <ExploreOverlay
            onClose={() => setExploreOpen(false)}
            onOpenTool={(toolId, fullView = false) => {
              setTool(toolId);
              setExploreOpen(false);
              if (fullView) setFullViewTool(toolId);
            }}
          />
        )}
      </AnimatePresence>

      {panel && <button className="mobile-scrim" onClick={() => setPanel(null)} aria-label="Close navigation" />}

      {profileOpen && (
        <div className="profile-popover">
          <div className="profile-summary">
            <span className="profile-avatar-large"><span>{initials}</span><img src="/assets/profile/avatar.png" alt="Profile" onError={(event) => { event.currentTarget.style.display = 'none'; }} /></span>
            <div><strong>{state.preferences.name}</strong><span>{state.preferences.plan} workspace</span></div>
            <ChevronRight size={16} />
          </div>
          <div className="profile-menu-list">
            <button onClick={() => openSettings('account')}><UserRound size={16} /><span>Profile</span></button>
            <button onClick={() => openSettings('appearance')}><Palette size={16} /><span>Appearance</span></button>
            <button onClick={() => openSettings('memory')}><Database size={16} /><span>Memory</span></button>
            <button onClick={() => setToast('Plan management is ready for a billing integration.')}><CreditCard size={16} /><span>Upgrade plan</span></button>
            <button onClick={() => openSettings('integrations')}><Settings size={16} /><span>Settings</span></button>
            <button onClick={() => setToast('Help center placeholder opened.')}><CircleHelp size={16} /><span>Help</span></button>
          </div>
          <button className="profile-logout" onClick={() => setToast('Logout is disabled in the local prototype.')}><LogOut size={16} /> Log out</button>
        </div>
      )}

      {projectDialogOpen && (
        <div className="modal-layer" role="presentation" onMouseDown={() => setProjectDialogOpen(false)}>
          <section className="modal-card project-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <header className="modal-header">
              <div>
                <span className="eyebrow">{activeProject ? 'Project memory' : 'Create project'}</span>
                <h2>{activeProject?.name ?? 'Save this conversation'}</h2>
              </div>
              <button className="icon-button" onClick={() => setProjectDialogOpen(false)} aria-label="Close dialog"><X size={18} /></button>
            </header>

            {activeProject ? (
              <div className="memory-detail-grid">
                <article><span>Goal</span><p>{activeProject.memory.goal}</p></article>
                <article><span>Current focus</span><p>{activeProject.memory.currentFocus}</p></article>
                <article><span>Last decision</span><p>{activeProject.memory.lastDecision}</p></article>
                <article><span>Next action</span><p>{activeProject.memory.nextAction}</p></article>
              </div>
            ) : (
              <div className="modal-form">
                <label>
                  Project name
                  <input
                    value={projectName}
                    onChange={(event) => setProjectName(event.target.value)}
                    placeholder="Example: Restoran Khabila"
                    autoFocus
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') confirmProject();
                    }}
                  />
                </label>
                <p>The current chat becomes the main discussion. You can create sub-chats from the project panel later.</p>
              </div>
            )}

            <footer className="modal-footer">
              <button className="secondary-button" onClick={() => setProjectDialogOpen(false)}>Close</button>
              {!activeProject && <button className="primary-button" onClick={confirmProject} disabled={!projectName.trim()}>Create project</button>}
            </footer>
          </section>
        </div>
      )}

      {settingsOpen && (
        <div className="modal-layer settings-layer" role="presentation" onMouseDown={() => setSettingsOpen(false)}>
          <section className="settings-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <header className="settings-mobile-header">
              <strong>Settings</strong>
              <button className="icon-button" onClick={() => setSettingsOpen(false)}><X size={18} /></button>
            </header>
            <aside className="settings-sidebar">
              <div className="settings-title"><span className="eyebrow">Intelligence OS</span><h2>Settings</h2></div>
              {([
                ['account', UserRound, 'Account'],
                ['appearance', Moon, 'Appearance'],
                ['memory', Database, 'Memory'],
                ['integrations', Sparkles, 'Integrations'],
              ] as const).map(([id, Icon, label]) => (
                <button key={id} className={settingsSection === id ? 'is-active' : ''} onClick={() => setSettingsSection(id)}>
                  <Icon size={16} /> {label}
                </button>
              ))}
              <button className="settings-close-desktop" onClick={() => setSettingsOpen(false)}><X size={16} /> Close</button>
            </aside>
            <div className="settings-content">
              {settingsSection === 'account' && (
                <section>
                  <span className="eyebrow">Account</span>
                  <h2>Personal details</h2>
                  <p className="settings-lead">Used for greetings and personal project context.</p>
                  <label className="settings-field">Display name<input value={state.preferences.name} onChange={(event) => updatePreferences({ name: event.target.value })} /></label>
                  <label className="settings-field">Workspace plan<input value={state.preferences.plan} readOnly /></label>
                </section>
              )}
              {settingsSection === 'appearance' && (
                <section>
                  <span className="eyebrow">Appearance</span>
                  <h2>Clean by default</h2>
                  <p className="settings-lead">The interface uses native system typography, consistent spacing, and minimal visual noise.</p>
                  <div className="settings-toggle-row">
                    <div><strong>Compact conversation spacing</strong><span>Reduce vertical space between chat messages.</span></div>
                    <button className={`switch ${state.preferences.compactMode ? 'is-on' : ''}`} onClick={() => updatePreferences({ compactMode: !state.preferences.compactMode })}><span /></button>
                  </div>
                </section>
              )}
              {settingsSection === 'memory' && (
                <section>
                  <span className="eyebrow">Memory</span>
                  <h2>Transparent project context</h2>
                  <p className="settings-lead">Project memory stores goals, decisions, progress, and the next action—not hidden personality guesses.</p>
                  <div className="settings-toggle-row">
                    <div><strong>Project memory</strong><span>Allow chats to read the active project summary.</span></div>
                    <button className={`switch ${state.preferences.memoryEnabled ? 'is-on' : ''}`} onClick={() => updatePreferences({ memoryEnabled: !state.preferences.memoryEnabled })}><span /></button>
                  </div>
                  <button className="danger-button" onClick={() => { resetPrototype(); setSettingsOpen(false); }}>Reset local prototype data</button>
                </section>
              )}
              {settingsSection === 'integrations' && (
                <section>
                  <span className="eyebrow">Integrations</span>
                  <h2>Connect real intelligence tools</h2>
                  <p className="settings-lead">This build uses a local response engine until you connect a secure server endpoint.</p>
                  <div className="integration-settings-list">
                    <article><span className="integration-logo"><Sparkles size={18} /></span><div><strong>LLM API</strong><span>Set VITE_AI_API_URL to your server endpoint.</span></div><small>Adapter ready</small></article>
                    <article><span className="integration-logo"><Bell size={18} /></span><div><strong>Automation and updates</strong><span>Connect scheduled jobs and notification delivery later.</span></div><small>Planned</small></article>
                    <article><span className="integration-logo"><Database size={18} /></span><div><strong>Supabase</strong><span>Replace local storage with database, auth, and storage.</span></div><small>Planned</small></article>
                  </div>
                </section>
              )}
            </div>
          </section>
        </div>
      )}

      {toast && (
        <div className="toast-message">
          <span>{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button onClick={toast.onAction}>{toast.actionLabel}</button>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
