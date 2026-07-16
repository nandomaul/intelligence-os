import { useState } from 'react';
import {
  ArrowRight,
  BrainCircuit,
  CalendarDays,
  Check,
  ChevronDown,
  Database,
  ExternalLink,
  MapPinned,
  MessageSquareMore,
  Minus,
  Network,
  Search,
  Settings2,
  Sparkles,
  Target,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getTool, getToolGroup } from '../data/toolCatalog';
import type { Project, ToolId } from '../types';

interface AdaptiveCanvasProps {
  activeTool: ToolId;
  expanded: boolean;
  project?: Project;
  onToggle: () => void;
  onOpenFullView: (toolId: ToolId) => void;
}

const canvasSpring = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 32,
  mass: 0.84,
};

const chartPoints = {
  green: [[4, 60], [36, 52], [92, 42], [148, 48], [210, 28], [258, 24], [294, 8]],
  red: [[4, 58], [42, 54], [96, 42], [150, 49], [210, 31], [252, 23], [294, 8]],
  blue: [[4, 58], [42, 50], [96, 35], [150, 43], [210, 25], [252, 19], [294, 7]],
} as const;

function smoothPath(points: readonly (readonly [number, number])[]) {
  if (points.length < 2) return '';
  const line = (point: readonly [number, number]) => `${point[0]},${point[1]}`;
  let path = `M ${line(points[0])}`;

  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    const previous = points[index - 1] ?? current;
    const afterNext = points[index + 2] ?? next;
    const controlOneX = current[0] + (next[0] - previous[0]) / 6;
    const controlOneY = current[1] + (next[1] - previous[1]) / 6;
    const controlTwoX = next[0] - (afterNext[0] - current[0]) / 6;
    const controlTwoY = next[1] - (afterNext[1] - current[1]) / 6;
    path += ` C ${controlOneX},${controlOneY} ${controlTwoX},${controlTwoY} ${next[0]},${next[1]}`;
  }

  return path;
}

function Sparkline({ variant = 'green' }: { variant?: keyof typeof chartPoints }) {
  const points = chartPoints[variant];
  const path = smoothPath(points);

  return (
    <div className={`sparkline-layer ${variant}`} aria-hidden="true">
      <svg className="tool-sparkline" viewBox="0 0 300 70" preserveAspectRatio="none">
        <motion.path
          d={path}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <div className="sparkline-markers">
        {points.slice(1).map(([x, y], index) => (
          <motion.span
            key={`${variant}-${x}-${y}`}
            className="sparkline-marker"
            style={{ left: `${(x / 300) * 100}%`, top: `${(y / 70) * 100}%` }}
            initial={{ opacity: 0, scale: 0.2 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.28 + index * 0.075, type: 'spring', stiffness: 430, damping: 24 }}
          />
        ))}
      </div>
    </div>
  );
}

function MetricStrip({ items }: {
  items: Array<{ label: string; value: string; detail: string; tone?: string }>;
}) {
  return (
    <motion.div className="metric-strip" layout>
      {items.map((item, index) => (
        <motion.div
          className={`metric-strip-item ${item.tone ? `tone-${item.tone}` : ''}`}
          key={item.label}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.045 }}
        >
          <span>{item.label}</span>
          <strong>{item.value}</strong>
          <small>{item.detail}</small>
        </motion.div>
      ))}
    </motion.div>
  );
}

function AnimatedChart({
  title,
  eyebrow,
  variant = 'green',
  footer,
  action,
  double,
}: {
  title: string;
  eyebrow: string;
  variant?: 'green' | 'red' | 'blue';
  footer: string;
  action?: string;
  double?: boolean;
}) {
  const [period, setPeriod] = useState<'7D' | '30D' | '90D'>('30D');
  return (
    <motion.section className="fluid-chart-surface" layout>
      <header>
        <div><span>{eyebrow}</span><strong>{title}</strong></div>
        <div className="period-switcher">
          {(['7D', '30D', '90D'] as const).map((value) => (
            <motion.button
              key={value}
              className={period === value ? 'is-active' : ''}
              onClick={() => setPeriod(value)}
              whileTap={{ scale: 0.92 }}
              layout
            >
              {value}
            </motion.button>
          ))}
        </div>
      </header>
      <AnimatePresence mode="wait">
        <motion.div
          key={period}
          className={`chart-stage ${double ? 'double' : ''}`}
          initial={{ opacity: 0, y: 7, filter: 'blur(5px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -5, filter: 'blur(4px)' }}
        >
          <Sparkline variant={variant} />
          {double && <Sparkline variant="blue" />}
          <span className="chart-baseline" />
        </motion.div>
      </AnimatePresence>
      <footer>
        <span>{footer}</span>
        {action && <motion.button whileTap={{ scale: 0.95 }}>{action} <Sparkles size={14} /></motion.button>}
      </footer>
    </motion.section>
  );
}

function OpportunityBoard() {
  return (
    <div className="tool-view-stack">
      <MetricStrip items={[
        { label: 'Records', value: '315', detail: '30 days' },
        { label: 'Rising', value: '90', detail: 'positive momentum', tone: 'green' },
        { label: 'Falling', value: '60', detail: 'needs review', tone: 'red' },
        { label: 'Reopened', value: '15', detail: 'old signal active', tone: 'blue' },
        { label: 'Potential value', value: 'Rp 8.2M', detail: 'not actual revenue', tone: 'green' },
      ]} />
      <AnimatedChart
        eyebrow="Opportunity activity"
        title="30-day market movement"
        footer="11 opportunities found today"
        action="Analyze today"
      />
    </div>
  );
}

function DeepAnalysis() {
  const rows = [
    ['Problem signal', 'Restaurant menu presentation is inconsistent across channels.', 'Strong'],
    ['Demand evidence', 'Expansion activity and high customer traffic are visible.', 'Medium'],
    ['Access', 'Public phone and Instagram contact are available.', 'Strong'],
    ['Risk', 'Budget and decision-maker access are still assumptions.', 'Open'],
  ];
  return (
    <div className="tool-analysis-layout fluid-analysis-layout">
      <section className="tool-analysis-main">
        <motion.div className="analysis-score" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}><strong>86</strong><span>Opportunity score</span></motion.div>
        <div><span className="tool-kicker">Deep analysis</span><h3>Restaurant visual redesign</h3><p>Evidence, assumptions, and risk stay separated before the system recommends execution.</p></div>
      </section>
      <section className="analysis-evidence-list clean-list">
        {rows.map(([title, detail, state], index) => (
          <motion.article key={title} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }}>
            <span className="evidence-check"><Check size={14} /></span><div><strong>{title}</strong><small>{detail}</small></div><em>{state}</em>
          </motion.article>
        ))}
      </section>
    </div>
  );
}

function StrategyView() {
  return (
    <div className="tool-view-stack">
      <MetricStrip items={[
        { label: 'Opportunity', value: 'Accepted', detail: 'ready to structure' },
        { label: 'Score', value: '70', detail: '64% confidence', tone: 'green' },
        { label: 'Status', value: 'Draft', detail: 'human gate required', tone: 'blue' },
      ]} />
      <div className="strategy-flow-list">
        {[
          ['Objective', 'Win one paid redesign project without overbuilding the first offer.'],
          ['Thesis', 'A focused visual audit creates more trust than a generic sales pitch.'],
          ['Constraints', 'Time, owner access, price sensitivity, and proof quality.'],
          ['Decision gate', 'Proceed after problem confirmation and budget range.'],
        ].map(([label, text], index) => (
          <motion.button key={label} whileHover={{ x: 4 }} whileTap={{ scale: 0.99 }}>
            <span>0{index + 1}</span><div><small>{label}</small><strong>{text}</strong></div><ArrowRight size={15} />
          </motion.button>
        ))}
      </div>
    </div>
  );
}

function FinanceView() {
  return (
    <div className="tool-view-stack">
      <MetricStrip items={[
        { label: 'Cash available', value: 'Rp 32.3jt', detail: 'current demo' },
        { label: 'Validation budget', value: 'Rp 6.1jt', detail: 'separate guardrail', tone: 'green' },
        { label: 'Forecast revenue', value: 'Rp 365.3jt', detail: '30 days', tone: 'green' },
        { label: 'Actual revenue', value: 'Rp 30jt', detail: '-92% vs forecast', tone: 'red' },
        { label: 'Runway', value: '7.1 months', detail: 'demo scenario', tone: 'yellow' },
      ]} />
      <AnimatedChart eyebrow="Actual vs forecast" title="Cash and revenue movement" footer="Forecast and actual remain separated" double />
    </div>
  );
}

function MarketingView() {
  return (
    <div className="tool-view-stack">
      <MetricStrip items={[
        { label: 'Active signals', value: '3', detail: '2 rising', tone: 'green' },
        { label: 'Campaigns', value: '2', detail: '1 active' },
        { label: 'Avg response', value: '2.4%', detail: 'internal demo', tone: 'green' },
        { label: 'Qualified leads', value: '36', detail: 'across campaigns', tone: 'yellow' },
        { label: 'Attributed revenue', value: 'Rp 0', detail: 'actual only', tone: 'red' },
      ]} />
      <div className="marketing-layout fluid-marketing-layout">
        <AnimatedChart eyebrow="Campaign pulse" title="Bogor Property Reality Check" footer="4.8% response · 36 leads · Rp 1.2jt budget" variant="red" />
        <section className="campaign-list clean-list"><header><span>Campaigns</span><strong>Choose experiment</strong></header><motion.button whileHover={{ x: 4 }}><i className="green" /><span><strong>Bogor Property Reality Check</strong><small>Instagram + TikTok · testing</small></span><ArrowRight size={15} /></motion.button><motion.button whileHover={{ x: 4 }}><i /><span><strong>Stop AI-Decorated Productivity</strong><small>LinkedIn · draft</small></span><ArrowRight size={15} /></motion.button></section>
      </div>
    </div>
  );
}

function CalendarView() {
  const [selected, setSelected] = useState(14);
  return (
    <div className="calendar-tool-layout fluid-calendar-layout">
      <section className="calendar-board"><header><button>‹</button><strong>July 2026</strong><button>›</button><span /><button className="is-active">Month</button></header><div className="calendar-weekdays">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((day) => <span key={day}>{day}</span>)}</div><div className="calendar-cells">{Array.from({ length: 28 }, (_, index) => {
        const day = index + 1;
        return <motion.button key={day} className={selected === day ? 'is-selected' : ''} onClick={() => setSelected(day)} whileTap={{ scale: 0.95 }}><strong>{day}</strong>{[12,14,16,18].includes(day) && <i />}{selected === day && <small>1 update</small>}</motion.button>;
      })}</div></section>
      <aside className="calendar-detail"><span>Selected date</span><h3>{selected} July 2026</h3><motion.article whileHover={{ x: 3 }}><Target size={18} /><div><strong>Review Opportunity Radar</strong><small>Choose one experiment to run this week.</small></div><ArrowRight size={15} /></motion.article></aside>
    </div>
  );
}

function MemoryView() {
  return (
    <div className="memory-tool-layout fluid-memory-layout">
      <section className="memory-ring-card"><span>Memory quality</span><motion.div className="memory-ring" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}><strong>86%</strong><small>quality</small></motion.div><p>Consistency, source traceability, contradiction handling, and outcome coverage.</p></section>
      <AnimatedChart eyebrow="Learning curve" title="Project intelligence" footer="v1.4 · last update 1 day ago" />
      <section className="scorecard"><header><span>Evaluation</span><strong>Agent scorecard</strong></header>{[['Reasoning',91],['Accuracy',78],['Memory',86],['Usefulness',89]].map(([label,value], index) => <div key={label as string}><span>{label}</span><strong>{value}%</strong><i><motion.em initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ delay: index * 0.08, duration: 0.65 }} /></i></div>)}</section>
    </div>
  );
}

function MapsView() {
  const [selected, setSelected] = useState(0);
  const places = [['Restaurant A','86','4.2 · 148 reviews'],['Restaurant B','78','4.4 · 96 reviews'],['Restaurant C','71','4.1 · 63 reviews']];
  return (
    <div className="maps-tool-layout fluid-maps-layout">
      <section className="real-map-placeholder"><div className="map-road road-one" /><div className="map-road road-two" /><motion.span animate={{ scale: selected === 0 ? 1.15 : 1 }} className="map-pin p1">1</motion.span><motion.span animate={{ scale: selected === 1 ? 1.15 : 1 }} className="map-pin p2">2</motion.span><motion.span animate={{ scale: selected === 2 ? 1.15 : 1 }} className="map-pin p3">3</motion.span><div className="map-search"><Search size={15} /><span>Restaurants around Bogor · 10 km</span></div><div className="map-status"><strong>3 qualified targets</strong><small>Google Maps adapter ready for a real API key</small></div></section>
      <aside className="map-results clean-list"><header><span>Ranked places</span><strong>Best opportunity first</strong></header>{places.map(([name,score,detail], index) => <motion.button key={name} className={selected === index ? 'is-selected' : ''} onClick={() => setSelected(index)} whileHover={{ x: 3 }}><span className="result-rank">{index+1}</span><div><strong>{name}</strong><small>{detail}</small></div><em>{score}</em></motion.button>)}</aside>
    </div>
  );
}

const developmentCopy: Record<string, { title: string; detail: string }> = {
  'agent-lab': { title: 'Agents develop here before production', detail: 'Role, data, memory, findings, evaluation, version, and promotion gate remain visible.' },
  'training-progress': { title: 'Training progress must be visible', detail: 'Compare learning curves instead of trusting a percentage alone.' },
  findings: { title: 'What did each agent discover?', detail: 'Challenge, compare, and approve findings before shared memory.' },
  evaluation: { title: 'Evaluate the whole intelligence profile', detail: 'Reasoning, accuracy, memory, usefulness, and errors are reviewed together.' },
  versions: { title: 'Every important change has a version', detail: 'Instructions, data access, memory, and behavior can be compared and restored.' },
  'promotion-gate': { title: 'Human approval protects production', detail: 'Agents cannot promote themselves or silently change the shared system.' },
};

function DevelopmentView({ toolId }: { toolId: ToolId }) {
  const copy = developmentCopy[toolId] ?? developmentCopy['agent-lab'];
  return (
    <div className="tool-view-stack">
      <div className="pipeline-flow">{[['Development','3'],['Testing','1'],['Review','0'],['Production','1']].map(([label,count], index) => <motion.button key={label} whileHover={{ y: -2 }}><span>0{index+1}</span><strong>{label}</strong><small>{count} agents</small>{index < 3 && <ArrowRight size={15} />}</motion.button>)}</div>
      <div className="agent-layout fluid-agent-layout">
        <section className="agent-copy"><span className="tool-kicker">Development intelligence</span><h3>{copy.title}</h3><p>{copy.detail}</p><motion.button whileTap={{ scale: 0.97 }}>Open selected agent <ArrowRight size={14} /></motion.button></section>
        <section className="agent-cards clean-list">{[['NI','Nando Intelligence','86','Production'],['BI','Bagus Intelligence','67','Testing'],['FI','Finance Intelligence','48','Development'],['MI','Marketing Intelligence','39','Development']].map(([initials,name,score,status], index) => <motion.article key={name} whileHover={{ x: 3 }} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.045 }}><span>{initials}</span><div><strong>{name}</strong><small>{status}</small><i><motion.em initial={{ width: 0 }} animate={{ width: `${score}%` }} /></i></div><b>{score}%</b></motion.article>)}</section>
      </div>
    </div>
  );
}

const workspaceCopy: Record<string, { title: string; detail: string }> = {
  projects: { title: 'Projects keep one objective and one memory', detail: 'Each project can contain a main chat, research, pricing, outreach, and execution sub-chats.' },
  'sub-chats': { title: 'Split complex work without losing context', detail: 'Sub-chats inherit approved project memory but keep their own focused discussion.' },
  'decision-room': { title: 'Humans and agents discuss one decision', detail: 'Mention a person or agent, attach evidence, and require approval before action.' },
  'shared-memory': { title: 'Only approved context becomes shared', detail: 'Private notes and agent findings stay separate until a human promotes them.' },
  tasks: { title: 'Turn decisions into measurable actions', detail: 'Every task keeps owner, deadline, evidence, and the decision that created it.' },
};

function WorkspaceView({ toolId, project }: { toolId: ToolId; project?: Project }) {
  const copy = workspaceCopy[toolId] ?? workspaceCopy.projects;
  return (
    <div className="workspace-tool-layout fluid-workspace-layout">
      <section className="workspace-project-card"><span className="tool-kicker">Active project</span><h3>{project?.name ?? 'Opportunity Intelligence OS'}</h3><p>{copy.title}</p><small>{copy.detail}</small><motion.button whileTap={{ scale: 0.97 }}>Open project <ArrowRight size={14} /></motion.button></section>
      <section className="workspace-folder-list clean-list"><header><span>Project structure</span><strong>Sub chats</strong></header>{['Main discussion','Opportunity analysis','Contact strategy','Finance simulation','Execution plan'].map((item,index) => <motion.button key={item} whileHover={{ x: 4 }}><span><MessageSquareMore size={15} /></span><div><strong>{item}</strong><small>{index === 0 ? 'Active now' : 'Ready when needed'}</small></div><ArrowRight size={15} /></motion.button>)}</section>
      <section className="workspace-memory-card"><BrainCircuit size={20} /><span>Project memory</span><strong>{project?.memory.currentFocus ?? 'Chat-first UI and contextual tools.'}</strong><small>{project?.memory.nextAction ?? 'Validate the next useful action.'}</small></section>
    </div>
  );
}

const systemCopy: Record<string, { title: string; detail: string }> = {
  'data-sources': { title: 'Agent reads only approved sources', detail: 'Raw data keeps source, timestamp, status, and access scope.' },
  'api-ai': { title: 'Each intelligence can use its own provider', detail: 'Provider, model, role, memory, and endpoint remain separate.' },
  integrations: { title: 'Connect external tools without exposing keys', detail: 'Google Maps, Supabase, webhooks, and business APIs run through a server layer.' },
  usage: { title: 'Usage must be visible before it becomes expensive', detail: 'Track model tokens, API requests, storage, scheduled jobs, and user limits.' },
  settings: { title: 'System behavior stays under human control', detail: 'Workspace, appearance, memory, notifications, privacy, and permissions.' },
  trash: { title: 'Soft delete first, restore when needed', detail: 'Hard delete requires permission, confirmation, and an audit record.' },
};

function SystemView({ toolId }: { toolId: ToolId }) {
  const copy = systemCopy[toolId] ?? systemCopy['data-sources'];
  const cards = [
    ['Market & Currency Feed','860 records','Demo',Database],
    ['Indonesia News & Regulation','312 records','Demo',Network],
    ['Internal Observations','148 records','Connected',BrainCircuit],
    ['Google Maps & Places','0 cached','Key required',MapPinned],
  ] as const;
  return (
    <div className="tool-view-stack">
      <section className="system-intro"><div><span className="tool-kicker">System intelligence</span><h3>{copy.title}</h3><p>{copy.detail}</p></div><motion.button whileTap={{ scale: 0.96 }}>Configure <Settings2 size={14} /></motion.button></section>
      <div className="system-source-list clean-list">{cards.map(([name,records,status,Icon], index) => <motion.button key={name} whileHover={{ x: 4 }} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }}><span><Icon size={18} /></span><div><strong>{name}</strong><small>{records}</small></div><em>{status}</em><ArrowRight size={15} /></motion.button>)}</div>
    </div>
  );
}

function GeneralView({ toolId }: { toolId: ToolId }) {
  const contentByTool: Partial<Record<ToolId, readonly [string, string]>> = {
    'new-analysis': ['Start a new structured analysis', 'Choose a project, source, and the question you need to decide.'],
    'daily-update': ['Today’s intelligence update', 'Two opportunities changed and one decision needs review.'],
    'search-chat': ['Search across conversations', 'Find a project, past decision, file, or agent finding.'],
    'upload-source': ['Add a source to the conversation', 'Documents, images, spreadsheets, links, and locations can become temporary context.'],
  };
  const content = contentByTool[toolId];
  if (!content) return null;
  return <section className="general-tool-card"><Sparkles size={22} /><div><span className="tool-kicker">General tool</span><h3>{content[0]}</h3><p>{content[1]}</p></div><motion.button whileTap={{ scale: 0.97 }}>Continue <ArrowRight size={14} /></motion.button></section>;
}

export function ToolBody({ toolId, project }: { toolId: ToolId; project?: Project }) {
  switch (toolId) {
    case 'opportunity-board': return <OpportunityBoard />;
    case 'deep-analysis': return <DeepAnalysis />;
    case 'strategy': return <StrategyView />;
    case 'finance': return <FinanceView />;
    case 'marketing': return <MarketingView />;
    case 'calendar': return <CalendarView />;
    case 'memory': return <MemoryView />;
    case 'maps': return <MapsView />;
    case 'agent-lab':
    case 'training-progress':
    case 'findings':
    case 'evaluation':
    case 'versions':
    case 'promotion-gate': return <DevelopmentView toolId={toolId} />;
    case 'projects':
    case 'sub-chats':
    case 'decision-room':
    case 'shared-memory':
    case 'tasks': return <WorkspaceView toolId={toolId} project={project} />;
    case 'data-sources':
    case 'api-ai':
    case 'integrations':
    case 'usage':
    case 'settings':
    case 'trash': return <SystemView toolId={toolId} />;
    default: return <GeneralView toolId={toolId} />;
  }
}

export function AdaptiveCanvas({ activeTool, expanded, project, onToggle, onOpenFullView }: AdaptiveCanvasProps) {
  if (activeTool === 'ask-anything') return null;

  const tool = getTool(activeTool);
  const group = getToolGroup(activeTool);
  const ToolIcon = tool.icon;

  return (
    <motion.section
      layout
      className={`adaptive-canvas tool-adaptive-canvas ${expanded ? 'is-expanded' : 'is-collapsed'}`}
      transition={canvasSpring}
    >
      <header className="canvas-header">
        <div className="canvas-title">
          <motion.span layout className="canvas-title-icon" style={{ '--canvas-accent': group.accent } as React.CSSProperties}>
            <ToolIcon size={17} />
          </motion.span>
          <div>
            <span className="eyebrow">{group.label}</span>
            <strong>{tool.label}{project ? ` · ${project.name}` : ''}</strong>
          </div>
        </div>
        <div className="canvas-header-actions">
          <motion.button className="canvas-open-button" onClick={() => onOpenFullView(activeTool)} whileTap={{ scale: 0.96 }} whileHover={{ x: 2 }}><ExternalLink size={14} /> Open full view</motion.button>
          <motion.button className="icon-button canvas-toggle-button" onClick={onToggle} aria-label={expanded ? 'Minimize canvas' : 'Expand canvas'} whileTap={{ scale: 0.88 }}>
            {expanded ? <Minus size={17} /> : <ChevronDown size={17} />}
          </motion.button>
        </div>
      </header>

      <AnimatePresence initial={false} mode="wait">
        {expanded ? (
          <motion.div
            key={activeTool}
            className="canvas-body tool-canvas-body"
            initial={{ opacity: 0, y: 12, filter: 'blur(7px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -7, filter: 'blur(5px)' }}
            transition={canvasSpring}
          >
            <ToolBody toolId={activeTool} project={project} />
          </motion.div>
        ) : (
          <motion.button
            key="collapsed"
            className="collapsed-canvas-line"
            onClick={onToggle}
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            whileHover={{ x: 2 }}
          >
            <Sparkles size={14} />
            <span>{tool.label} is active</span>
            <ChevronDown size={15} />
          </motion.button>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
