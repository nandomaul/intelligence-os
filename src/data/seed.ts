import type { DailyUpdate, IntelligenceState } from '../types';

const now = new Date();
const minutesAgo = (minutes: number) =>
  new Date(now.getTime() - minutes * 60_000).toISOString();

export const initialState: IntelligenceState = {
  preferences: {
    name: 'Nando',
    plan: 'Founder',
    memoryEnabled: true,
    compactMode: false,
  },
  activeConversationId: 'chat-home',
  activeMode: 'general',
  activeTool: 'ask-anything',
  canvasExpanded: true,
  projects: [
    {
      id: 'project-opportunity-os',
      name: 'Opportunity Intelligence OS',
      description: 'Chat-first product redesign and intelligence engine.',
      accent: '#36a86b',
      conversationIds: ['chat-os-redesign', 'chat-os-api'],
      memory: {
        goal: 'Build a clean conversational operating system for opportunity discovery.',
        currentFocus: 'Chat-first UI, project memory, contextual workspaces, and API readiness.',
        lastDecision: 'Remove the dashboard-first experience and make chat the default home.',
        nextAction: 'Validate the V1 interface before wiring real LLM and Maps APIs.',
      },
    },
    {
      id: 'project-khabila',
      name: 'Restoran Khabila',
      description: 'Opportunity research and outreach strategy for restaurant design services.',
      accent: '#b95fc4',
      conversationIds: ['chat-khabila-main', 'chat-khabila-outreach'],
      memory: {
        goal: 'Win a restaurant menu redesign project.',
        currentFocus: 'Qualify nearby restaurants and prepare the first outreach approach.',
        lastDecision: 'Prioritize businesses with active growth signals and weak visual menus.',
        nextAction: 'Build an offer and contact sequence for the top target.',
      },
    },
    {
      id: 'project-property',
      name: 'Subsidi Rumah Bogor',
      description: 'Property lead funnel, website, content, and conversion system.',
      accent: '#4b72d7',
      conversationIds: ['chat-property'],
      memory: {
        goal: 'Generate qualified housing leads through a clean digital funnel.',
        currentFocus: 'Website presentation, social content, and WhatsApp conversion.',
        lastDecision: 'Keep the public brand searchable and the project identity specific.',
        nextAction: 'Measure inquiry quality and improve the highest-friction step.',
      },
    },
  ],
  conversations: [
    {
      id: 'chat-home',
      title: 'New intelligence session',
      pinned: false,
      mode: 'general',
      activeTool: 'ask-anything',
      updatedAt: minutesAgo(2),
      messages: [],
    },
    {
      id: 'chat-os-redesign',
      title: 'Chat-first web redesign',
      projectId: 'project-opportunity-os',
      pinned: true,
      mode: 'development',
      activeTool: 'agent-lab',
      updatedAt: minutesAgo(18),
      messages: [
        {
          id: 'm-os-1',
          role: 'assistant',
          content:
            'The product direction is now locked: chat is the default home, while projects and intelligence tools appear only when the conversation needs them.',
          createdAt: minutesAgo(22),
          actions: [
            { id: 'review-ui', label: 'Review interface', kind: 'primary' },
            { id: 'open-memory', label: 'Open memory', kind: 'secondary' },
          ],
        },
      ],
    },
    {
      id: 'chat-os-api',
      title: 'API and Maps architecture',
      projectId: 'project-opportunity-os',
      pinned: false,
      mode: 'system',
      activeTool: 'api-ai',
      updatedAt: minutesAgo(85),
      messages: [
        {
          id: 'm-api-1',
          role: 'user',
          content: 'Can the system connect to an LLM and Google Maps directly?',
          createdAt: minutesAgo(90),
        },
        {
          id: 'm-api-2',
          role: 'assistant',
          content:
            'Yes. The recommended architecture keeps credentials on a server-side layer, lets the LLM choose approved tools, and renders Maps or structured results inside the adaptive canvas above this chat.',
          createdAt: minutesAgo(88),
        },
      ],
    },
    {
      id: 'chat-khabila-main',
      title: 'Restaurant opportunity scan',
      projectId: 'project-khabila',
      pinned: true,
      mode: 'opportunity',
      activeTool: 'opportunity-board',
      updatedAt: minutesAgo(210),
      messages: [
        {
          id: 'm-kh-1',
          role: 'assistant',
          content:
            'Three restaurant targets show early potential. Target A has the strongest combination of visible growth, weak menu presentation, and reachable contact information.',
          createdAt: minutesAgo(215),
          actions: [
            { id: 'analyze-target', label: 'Analyze target A', kind: 'primary' },
            { id: 'build-approach', label: 'Build approach', kind: 'secondary' },
          ],
        },
      ],
    },
    {
      id: 'chat-khabila-outreach',
      title: 'Outreach and pricing',
      projectId: 'project-khabila',
      pinned: false,
      mode: 'workspace',
      activeTool: 'projects',
      updatedAt: minutesAgo(310),
      messages: [],
    },
    {
      id: 'chat-property',
      title: 'Property funnel review',
      projectId: 'project-property',
      pinned: true,
      mode: 'workspace',
      activeTool: 'projects',
      updatedAt: minutesAgo(440),
      messages: [],
    },
    {
      id: 'chat-youtube',
      title: 'YouTube growth analysis',
      pinned: false,
      mode: 'general',
      activeTool: 'ask-anything',
      updatedAt: minutesAgo(610),
      messages: [],
    },
  ],
};

export const dailyUpdates: DailyUpdate[] = [
  {
    id: 'update-1',
    title: 'Opportunity score changed',
    detail: 'Restaurant target A moved from 78 to 86 after a new growth signal.',
    type: 'opportunity',
  },
  {
    id: 'update-2',
    title: 'One decision needs review',
    detail: 'The first outreach channel has not been approved yet.',
    type: 'decision',
  },
  {
    id: 'update-3',
    title: 'System is ready',
    detail: 'Local memory and project history are available in this prototype.',
    type: 'system',
  },
];
