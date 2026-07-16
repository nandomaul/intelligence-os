import { ArrowRight, X } from 'lucide-react';
import { motion } from 'motion/react';
import { TOOL_GROUPS } from '../data/toolCatalog';
import type { ToolId } from '../types';

interface ExploreOverlayProps {
  onClose: () => void;
  onOpenTool: (toolId: ToolId, fullView?: boolean) => void;
}

export function ExploreOverlay({ onClose, onOpenTool }: ExploreOverlayProps) {
  return (
    <motion.div
      className="explore-layer"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={onClose}
    >
      <motion.section
        className="explore-panel"
        initial={{ opacity: 0, y: 18, scale: 0.985, filter: 'blur(10px)' }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
        exit={{ opacity: 0, y: 14, scale: 0.99, filter: 'blur(8px)' }}
        transition={{ type: 'spring', stiffness: 320, damping: 31, mass: 0.86 }}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header>
          <div>
            <span>Explore Intelligence OS</span>
            <h2>Choose a workspace, then open its serious view.</h2>
          </div>
          <motion.button onClick={onClose} whileTap={{ scale: 0.88 }} aria-label="Close explore">
            <X size={18} />
          </motion.button>
        </header>

        <div className="explore-content">
          <section className="explore-groups">
            {TOOL_GROUPS.map((group, index) => {
              const GroupIcon = group.icon;
              return (
                <motion.article
                  key={group.id}
                  className="explore-group"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                >
                  <button
                    className="explore-group-head"
                    onClick={() => onOpenTool(group.defaultTool)}
                  >
                    <span style={{ '--explore-accent': group.accent } as React.CSSProperties}>
                      <GroupIcon size={18} />
                    </span>
                    <div>
                      <strong>{group.label}</strong>
                      <small>{group.tools.length} connected views</small>
                    </div>
                    <ArrowRight size={16} />
                  </button>

                  <div className="explore-tool-list">
                    {group.tools.map((tool) => {
                      const ToolIcon = tool.icon;
                      return (
                        <motion.button
                          key={tool.id}
                          onClick={() => onOpenTool(tool.id, true)}
                          whileHover={{ x: 4 }}
                          whileTap={{ scale: 0.98 }}
                        >
                          <ToolIcon size={15} />
                          <span>{tool.label}</span>
                          <small>Open detail</small>
                        </motion.button>
                      );
                    })}
                  </div>
                </motion.article>
              );
            })}
          </section>
        </div>
      </motion.section>
    </motion.div>
  );
}
