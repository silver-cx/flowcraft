import { useStore, type FlowChart } from '../stores/useStore';
import { SCENARIOS, getScenario, buildFinal, recommendedAnswers } from './scenarios';

interface DemoProject {
  id: string;
  title: string;
  description: string;
  phase: number;
  owner: string;
  scenario: string;
  raw_input: string;
  flowchart_data: FlowChart | null;
  branch_answers: unknown[];
  created_at: string;
  updated_at: string;
}

const STORAGE_KEY = 'flowcraft-demo-projects-v2';

let activeScenarioId: string = SCENARIOS[0].id;
let memory: DemoProject[] | null = null;

function now(offsetMin = 0) {
  return new Date(Date.now() - offsetMin * 60000).toISOString().slice(0, 19).replace('T', ' ');
}

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function seed(): DemoProject[] {
  const [done, fresh] = SCENARIOS;
  return [
    {
      id: 'demo-' + fresh.id,
      title: fresh.title,
      description: '示例 · 从第一步开始体验完整流程',
      phase: 1,
      owner: '访客',
      scenario: fresh.id,
      raw_input: fresh.rawInput,
      flowchart_data: null,
      branch_answers: [],
      created_at: now(5),
      updated_at: now(5),
    },
    {
      id: 'demo-' + done.id,
      title: done.title,
      description: '示例 · 已走完三个阶段，可直接查看最终流程图',
      phase: 4,
      owner: '访客',
      scenario: done.id,
      raw_input: done.rawInput,
      flowchart_data: buildFinal(done, recommendedAnswers(done)),
      branch_answers: recommendedAnswers(done),
      created_at: now(60 * 26),
      updated_at: now(60 * 26),
    },
  ];
}

function load(): DemoProject[] {
  if (memory) return memory;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    memory = raw ? JSON.parse(raw) : seed();
  } catch {
    memory = seed();
  }
  return memory!;
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
  } catch {
    // 截图过大超出 localStorage 配额时只保留在内存里
  }
}

export function resetDemo() {
  memory = seed();
  persist();
}

export function demoScenarioInput() {
  return getScenario(activeScenarioId).rawInput;
}

const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

export async function demoRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  await delay(120);
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body as string) : {};
  const projects = load();
  const match = path.match(/^\/projects\/([^/]+)$/);

  if (path === '/auth/status') return { initialized: true } as T;

  if (path === '/projects' && method === 'GET') {
    const list = [...projects]
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .map(({ flowchart_data, branch_answers, raw_input, ...p }) => p);
    return { projects: list } as T;
  }

  if (path === '/projects' && method === 'POST') {
    const sc = getScenario(body.scenario);
    const p: DemoProject = {
      id: 'demo-' + uid(),
      title: body.title || sc.title,
      description: body.description || '',
      phase: 1,
      owner: '访客',
      scenario: sc.id,
      raw_input: sc.rawInput,
      flowchart_data: null,
      branch_answers: [],
      created_at: now(),
      updated_at: now(),
    };
    projects.push(p);
    persist();
    return { project: p } as T;
  }

  if (match) {
    const idx = projects.findIndex(p => p.id === match[1]);
    if (idx < 0) throw new Error('项目不存在');
    if (method === 'GET') {
      activeScenarioId = projects[idx].scenario;
      return { project: projects[idx] } as T;
    }
    if (method === 'PUT') {
      projects[idx] = { ...projects[idx], ...body, updated_at: now() };
      persist();
      return { project: projects[idx] } as T;
    }
    if (method === 'DELETE') {
      projects.splice(idx, 1);
      persist();
      return { success: true } as T;
    }
  }

  throw new Error('演示版不支持该操作');
}

export async function demoStream(
  path: string,
  body: any,
  onChunk: (text: string) => void,
  onDone: (fullContent: string) => void,
  onError: (error: string) => void
) {
  const sc = getScenario(activeScenarioId);
  let payload: unknown;

  switch (path) {
    case '/ai/parse-flow':
      payload = sc.parsed;
      break;
    case '/ai/ask-branches':
      payload = { questions: sc.questions };
      break;
    case '/ai/gen-ui':
      payload = { nodeUiDescriptions: sc.ui };
      break;
    case '/ai/generate-full': {
      const { flowchart, branchQuestions } = useStore.getState();
      let base: FlowChart | null = flowchart;
      try { base = JSON.parse(body.baseFlow); } catch { /* use store */ }
      payload = buildFinal(sc, branchQuestions, base);
      break;
    }
    default:
      onError('演示版不支持该操作');
      return;
  }

  const full = JSON.stringify(payload, null, 2);
  await delay(500);
  const steps = 140;
  const size = Math.max(8, Math.ceil(full.length / steps));
  for (let i = 0; i < full.length; i += size) {
    onChunk(full.slice(i, i + size));
    await delay(18);
  }
  onDone(full);
}
