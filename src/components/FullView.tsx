import { ArrowLeft, History, MessageSquareMore, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getTool, getToolGroup } from '../data/toolCatalog';
import type { Project, ToolId } from '../types';
import { ToolBody } from './AdaptiveCanvas';

interface FullViewProps {
  activeTool: ToolId;
  project?: Project;
  onBack: () => void;
  onToolChange: (toolId: ToolId) => void;
}

const viewSpring = {
  type: 'spring' as const,
  stiffness: 310,
  damping: 31,
  mass: 0.88,
};

const historyByMode = {
  general: ['Daily intelligence review', 'Uploaded source analysis', 'Project checkpoint'],
  opportunity: ['Restaurant opportunity scan', 'Bogor property signal', 'Local business comparison'],
  development: ['Nando Intelligence v1.4', 'Training cycle 18', 'Promotion review'],
  workspace: ['Opportunity Intelligence OS', 'Restoran Khabila', 'Subsidi Rumah Bogor'],
  system: ['Google Maps adapter', 'LLM provider setup', 'Source access audit'],
};

export function FullView({ activeTool, project, onBack, onToolChange }: FullViewProps) {
  const tool = getTool(activeTool);
  const group = getToolGroup(activeTool);
  const ToolIcon = tool.icon;

  return (
    <motion.section
      className="full-view-stage"
      initial={{ opacity: 0, x: 24, filter: 'blur(10px)' }}
      animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
      exit={{ opacity: 0, x: 18, filter: 'blur(7px)' }}
      transition={viewSpring}
    >
      <header className="full-view-header">
        <motion.button className="full-view-back" onClick={onBack} whileTap={{ scale: 0.92 }}>
          <ArrowLeft size={18} /> Back to chat
        </motion.button>
        <div className="full-view-title">
          <span className="full-view-icon" style={{ '--full-accent': group.accent } as React.CSSProperties}><ToolIcon size={19} /></span>
          <div><span>{group.label}</span><strong>{tool.label}{project ? ` · ${project.name}` : ''}</strong></div>
        </div>
        <motion.button className="full-view-chat" onClick={onBack} whileTap={{ scale: 0.95 }}>
          <MessageSquareMore size={16} /> Continue in chat
        </motion.button>
      </header>

      <div className="full-view-layout">
        <aside className="full-view-sidebar">
          <div className="full-view-section-label">Views</div>
          <nav>
            {group.tools.map((item) => {
              const ItemIcon = item.icon;
              return (
                <motion.button
                  key={item.id}
                  className={item.id === activeTool ? 'is-active' : ''}
                  onClick={() => onToolChange(item.id)}
                  whileHover={{ x: 4 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <ItemIcon size={16} /><span>{item.label}</span>
                </motion.button>
              );
            })}
          </nav>
          <div className="full-view-section-label history-label"><History size={13} /> Recent history</div>
          <div className="full-view-history">
            {historyByMode[group.id].map((item, index) => (
              <motion.button key={item} whileHover={{ x: 3 }}>
                <span>{item}</span><small>{index === 0 ? 'Today' : `${index + 1}d`}</small>
              </motion.button>
            ))}
          </div>
        </aside>

        <main className="full-view-content">
          <div className="full-view-content-heading">
            <div><span className="eyebrow">Serious mode</span><h1>{tool.label}</h1><p>{tool.description}</p></div>
            <div className="full-view-live"><span /><strong>Chat data continues in the background</strong></div>
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTool}
              className="full-view-tool-body"
              initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(5px)' }}
              transition={viewSpring}
            >
              <ToolBody toolId={activeTool} project={project} />
            </motion.div>
          </AnimatePresence>
          <motion.button className="full-view-bottom-chat" onClick={onBack} whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
            <Sparkles size={17} /> Ask Intelligence about this view
          </motion.button>
        </main>
      </div>
    </motion.section>
  );
}
