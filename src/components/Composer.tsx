import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUp,
  ChevronDown,
  FileText,
  Image,
  Link,
  MapPin,
  Maximize2,
  MemoryStick,
  Plus,
  Square,
  X,
} from 'lucide-react';
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
} from 'motion/react';
import {
  DEFAULT_TOOL_BY_MODE,
  TOOL_BY_ID,
  TOOL_GROUPS,
} from '../data/toolCatalog';
import type {
  AttachmentItem,
  IntelligenceMode,
  ToolId,
} from '../types';
import '../toolDock.css';

interface ComposerProps {
  mode: IntelligenceMode;
  activeTool: ToolId;
  projectName?: string;
  attachments: AttachmentItem[];
  thinking: boolean;
  disabled?: boolean;
  onToolChange: (toolId: ToolId) => void;
  onAttachmentsChange: (attachments: AttachmentItem[]) => void;
  onSend: (message: string) => void;
  onStop: () => void;
  onOpenFullView: (toolId: ToolId) => void;
  onRequestScrollToBottom: () => void;
}

const islandSpring = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
  mass: 0.78,
};

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function Composer({
  mode,
  activeTool,
  projectName,
  attachments,
  thinking,
  disabled,
  onToolChange,
  onAttachmentsChange,
  onSend,
  onStop,
  onOpenFullView,
  onRequestScrollToBottom,
}: ComposerProps) {
  const [value, setValue] = useState('');
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [expandedGroup, setExpandedGroup] = useState<IntelligenceMode | null>(null);
  const [popoverPosition, setPopoverPosition] = useState({ left: 16, bottom: 100 });
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const plusButtonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const selectedTool = TOOL_BY_ID[activeTool];

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = '0px';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 152)}px`;
  }, [value]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      const insideComposer = composerRef.current?.contains(target);
      const insidePopover = popoverRef.current?.contains(target);
      if (!insideComposer && !insidePopover) setAttachMenuOpen(false);
    };

    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  useEffect(() => {
    if (!attachMenuOpen) return;

    const updatePosition = () => {
      const button = plusButtonRef.current;
      if (!button) return;
      const rect = button.getBoundingClientRect();
      const menuWidth = Math.min(330, window.innerWidth - 24);
      const left = Math.max(12, Math.min(rect.left, window.innerWidth - menuWidth - 12));
      const bottom = Math.max(84, window.innerHeight - rect.top + 12);
      setPopoverPosition({ left, bottom });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [attachMenuOpen]);

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed || thinking || disabled) return;
    onSend(trimmed);
    setValue('');
    setAttachMenuOpen(false);
    onRequestScrollToBottom();
  };

  const addLink = () => {
    const link = window.prompt('Paste a reference link');
    if (!link?.trim()) return;
    onAttachmentsChange([
      ...attachments,
      { id: uid('link'), name: link.trim(), type: 'link' },
    ]);
    setAttachMenuOpen(false);
  };

  const addMemory = () => {
    onAttachmentsChange([
      ...attachments,
      {
        id: uid('memory'),
        name: projectName ? `${projectName} memory` : 'Workspace memory',
        type: 'memory',
      },
    ]);
    setAttachMenuOpen(false);
  };

  const addLocation = () => {
    onAttachmentsChange([
      ...attachments,
      { id: uid('location'), name: 'Bogor · 10 km radius', type: 'location' },
    ]);
    setAttachMenuOpen(false);
  };

  const chooseTool = (toolId: ToolId, button?: HTMLButtonElement) => {
    onToolChange(toolId);
    setExpandedGroup(TOOL_BY_ID[toolId].mode);
    onRequestScrollToBottom();
    button?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };

  const openGroup = (groupMode: IntelligenceMode, button?: HTMLButtonElement) => {
    setAttachMenuOpen(false);

    if (expandedGroup === groupMode) {
      setExpandedGroup(null);
      return;
    }

    if (mode !== groupMode) onToolChange(DEFAULT_TOOL_BY_MODE[groupMode]);
    setExpandedGroup(groupMode);
    onRequestScrollToBottom();
    button?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };

  const placeholder = useMemo(() => {
    if (projectName) return `Ask about ${projectName}…`;
    if (activeTool === 'ask-anything') return 'Ask anything…';
    return `Ask ${selectedTool.label.toLowerCase()}…`;
  }, [activeTool, projectName, selectedTool.label]);

  const handleFiles = (files: File[], type: 'file' | 'image') => {
    if (!files.length) return;
    onAttachmentsChange([
      ...attachments,
      ...files.map((file) => ({
        id: uid(type),
        name: file.name,
        type,
        size: file.size,
      })),
    ]);
    setAttachMenuOpen(false);
    onRequestScrollToBottom();
  };

  const attachmentPopover = attachMenuOpen ? createPortal(
    <AnimatePresence>
      <motion.div
        ref={popoverRef}
        className="attachment-menu-portal"
        style={{ left: popoverPosition.left, bottom: popoverPosition.bottom }}
        initial={{ opacity: 0, y: 16, scale: 0.94, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
        exit={{ opacity: 0, y: 10, scale: 0.96, filter: 'blur(6px)' }}
        transition={islandSpring}
      >
        <div className="attachment-menu-title">
          <strong>Add temporary context</strong>
          <span>The source file disappears after the request. Only approved understanding can enter memory.</span>
        </div>
        <button onClick={() => fileInputRef.current?.click()}>
          <span className="attachment-menu-icon"><FileText size={17} /></span>
          <span><strong>Upload file</strong><small>PDF, document, spreadsheet</small></span>
        </button>
        <button onClick={() => imageInputRef.current?.click()}>
          <span className="attachment-menu-icon"><Image size={17} /></span>
          <span><strong>Add image</strong><small>Screenshot, photo, visual reference</small></span>
        </button>
        <button onClick={addLink}>
          <span className="attachment-menu-icon"><Link size={17} /></span>
          <span><strong>Add link</strong><small>Website or external source</small></span>
        </button>
        <div className="attachment-menu-separator" />
        <button onClick={addMemory}>
          <span className="attachment-menu-icon"><MemoryStick size={17} /></span>
          <span><strong>Use memory</strong><small>Approved project understanding</small></span>
        </button>
        <button onClick={addLocation}>
          <span className="attachment-menu-icon"><MapPin size={17} /></span>
          <span><strong>Add location</strong><small>Maps, radius, or target area</small></span>
        </button>
      </motion.div>
    </AnimatePresence>,
    document.body,
  ) : null;

  return (
    <div className="composer-dock composer-v3" ref={composerRef}>
      <motion.div
        layout
        className={`composer-shell ${thinking ? 'is-thinking' : ''}`}
        transition={islandSpring}
      >
        <AnimatePresence initial={false}>
          {attachments.length > 0 && (
            <motion.div
              className="attachment-strip"
              initial={{ opacity: 0, y: 8, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: 6, height: 0 }}
            >
              {attachments.map((attachment) => (
                <motion.span
                  layout
                  className="attachment-chip"
                  key={attachment.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                >
                  {attachment.type === 'file' && <FileText size={13} />}
                  {attachment.type === 'image' && <Image size={13} />}
                  {attachment.type === 'link' && <Link size={13} />}
                  {attachment.type === 'memory' && <MemoryStick size={13} />}
                  {attachment.type === 'location' && <MapPin size={13} />}
                  <span>{attachment.name}</span>
                  <button
                    aria-label={`Remove ${attachment.name}`}
                    onClick={() => onAttachmentsChange(attachments.filter((item) => item.id !== attachment.id))}
                  >
                    <X size={12} />
                  </button>
                </motion.span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <textarea
          ref={textareaRef}
          value={value}
          rows={1}
          onFocus={onRequestScrollToBottom}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
          placeholder={placeholder}
          disabled={disabled}
          aria-label="Message"
        />

        <div className="composer-controls composer-controls-v3">
          <MotionConfig transition={islandSpring}>
            <LayoutGroup id="composer-tool-dock-v5">
              <motion.div className="composer-tool-strip" layout>
                <motion.button
                  ref={plusButtonRef}
                  layout
                  whileTap={{ scale: 0.86 }}
                  whileHover={{ scale: 1.04 }}
                  className={`composer-round-button ${attachMenuOpen ? 'is-active' : ''}`}
                  aria-label="Add temporary context"
                  title="Add file, image, link, memory, or location"
                  onClick={() => {
                    setAttachMenuOpen((current) => !current);
                    onRequestScrollToBottom();
                  }}
                >
                  <Plus size={19} />
                </motion.button>

                <input
                  ref={fileInputRef}
                  className="visually-hidden"
                  type="file"
                  multiple
                  onChange={(event) => {
                    handleFiles(Array.from(event.target.files ?? []), 'file');
                    event.target.value = '';
                  }}
                />
                <input
                  ref={imageInputRef}
                  className="visually-hidden"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(event) => {
                    handleFiles(Array.from(event.target.files ?? []), 'image');
                    event.target.value = '';
                  }}
                />

                {TOOL_GROUPS.map((group) => {
                  const GroupIcon = group.icon;
                  const isActive = group.id === mode;
                  const isExpanded = expandedGroup === group.id;

                  return (
                    <motion.div className="tool-group-inline" key={group.id} layout>
                      {isActive && !isExpanded ? (
                        <motion.button
                          layoutId={`tool-group-${group.id}`}
                          layout
                          className="active-tool-pill"
                          style={{ '--tool-accent': group.accent } as CSSProperties}
                          onClick={(event) => openGroup(group.id, event.currentTarget)}
                          whileTap={{ scale: 0.96 }}
                          aria-label={`Open ${group.label} tools`}
                        >
                          <span className="active-tool-icon"><GroupIcon size={16} /></span>
                          <span className="active-tool-copy">
                            <strong>{group.label}</strong>
                            <small>{selectedTool.shortLabel}</small>
                          </span>
                          <ChevronDown size={14} />
                        </motion.button>
                      ) : (
                        <motion.button
                          layoutId={`tool-group-${group.id}`}
                          layout
                          className={`tool-group-dot ${isActive ? 'is-active' : ''}`}
                          style={{ '--tool-accent': group.accent } as CSSProperties}
                          onClick={(event) => openGroup(group.id, event.currentTarget)}
                          whileTap={{ scale: 0.84 }}
                          whileHover={{ scale: 1.06 }}
                          aria-label={`${group.label} tools`}
                          title={group.label}
                        >
                          <GroupIcon size={16} />
                        </motion.button>
                      )}

                      <AnimatePresence initial={false} mode="popLayout">
                        {isExpanded && (
                          <motion.div
                            className="inline-subtool-row"
                            layout
                            initial={{ opacity: 0, maxWidth: 0, x: -12, filter: 'blur(7px)' }}
                            animate={{ opacity: 1, maxWidth: 1400, x: 0, filter: 'blur(0px)' }}
                            exit={{ opacity: 0, maxWidth: 0, x: -8, filter: 'blur(6px)' }}
                            transition={islandSpring}
                          >
                            {group.tools.map((tool, index) => {
                              const ToolIcon = tool.icon;
                              const selected = tool.id === activeTool;
                              return (
                                <motion.button
                                  layout
                                  key={tool.id}
                                  className={`subtool-pill ${selected ? 'is-selected' : ''}`}
                                  style={{ '--tool-accent': group.accent } as CSSProperties}
                                  onClick={(event) => chooseTool(tool.id, event.currentTarget)}
                                  initial={{ opacity: 0, scale: 0.86, x: -8 }}
                                  animate={{ opacity: 1, scale: 1, x: 0 }}
                                  exit={{ opacity: 0, scale: 0.88, x: -5 }}
                                  transition={{ ...islandSpring, delay: index * 0.018 }}
                                  whileTap={{ scale: 0.94 }}
                                  whileHover={{ y: -1 }}
                                  title={tool.description}
                                >
                                  <ToolIcon size={14} />
                                  <span>{tool.shortLabel}</span>
                                </motion.button>
                              );
                            })}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}

                <motion.button
                  layout
                  whileTap={{ scale: 0.86 }}
                  whileHover={{ scale: 1.04 }}
                  className="focus-view-button"
                  aria-label="Open current tool in full view"
                  title={`Open ${selectedTool.label} in full view`}
                  onClick={() => onOpenFullView(activeTool)}
                >
                  <Maximize2 size={16} />
                </motion.button>
              </motion.div>
            </LayoutGroup>
          </MotionConfig>

          <motion.button
            className={`send-button ${thinking ? 'is-stop' : ''}`}
            onClick={thinking ? onStop : submit}
            disabled={!thinking && (!value.trim() || disabled)}
            aria-label={thinking ? 'Stop response' : 'Send message'}
            whileTap={{ scale: 0.88 }}
            whileHover={!thinking && value.trim() ? { scale: 1.04 } : undefined}
            transition={islandSpring}
          >
            <AnimatePresence mode="wait" initial={false}>
              {thinking ? (
                <motion.span key="stop" initial={{ opacity: 0, scale: 0.7, rotate: -20 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={{ opacity: 0, scale: 0.7, rotate: 20 }}>
                  <Square size={14} fill="currentColor" />
                </motion.span>
              ) : (
                <motion.span key="send" initial={{ opacity: 0, scale: 0.7, y: 4 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.7, y: -4 }}>
                  <ArrowUp size={18} />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </motion.div>
      <p className="composer-disclaimer">Temporary files are not stored. Approved understanding may be saved to project memory.</p>
      {attachmentPopover}
    </div>
  );
}
