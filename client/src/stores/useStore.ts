import { create } from 'zustand';
import { api } from '../api/client';
import { IS_DEMO } from '../demo/flag';

export interface FlowNode {
  id: string;
  type: 'start' | 'process' | 'decision' | 'terminal';
  label: string;
  detail?: string;
  uiType?: string;
  uiDesc?: string;
  screenshot?: string;
}

export interface FlowEdge {
  from: string;
  to: string;
  label?: string;
  condition?: string;
}

export interface FlowChart {
  title: string;
  subtitle: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export interface BranchQuestion {
  id: string;
  question: string;
  relatedNodeId: string;
  options: string[];
  answer?: string;
  excluded?: boolean;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  phase: number;
  owner: string;
  created_at: string;
  updated_at: string;
}

interface AppState {
  authenticated: boolean;
  initialized: boolean | null;
  nickname: string;
  view: 'projects' | 'editor';

  currentPhase: number;
  panelOpen: boolean;
  flowchart: FlowChart | null;
  branchQuestions: BranchQuestion[];
  aiStreaming: boolean;
  streamContent: string;

  projectId: string | null;
  projectTitle: string;
  projects: Project[];
  rawInput: string;

  setAuthenticated: (v: boolean) => void;
  setInitialized: (v: boolean) => void;
  setNickname: (n: string) => void;
  setView: (v: 'projects' | 'editor') => void;
  setCurrentPhase: (n: number) => void;
  togglePanel: () => void;
  setPanelOpen: (v: boolean) => void;
  setFlowchart: (fc: FlowChart | null) => void;
  setBranchQuestions: (qs: BranchQuestion[]) => void;
  answerQuestion: (qId: string, answer: string) => void;
  excludeQuestion: (qId: string) => void;
  setAiStreaming: (v: boolean) => void;
  setStreamContent: (s: string) => void;
  appendStreamContent: (s: string) => void;
  setProjectId: (id: string | null) => void;
  setProjectTitle: (t: string) => void;
  setProjects: (p: Project[]) => void;
  setRawInput: (s: string) => void;

  loadProjects: () => Promise<void>;
  createProject: (title: string, description?: string, scenario?: string) => Promise<string>;
  loadProject: (id: string) => Promise<void>;
  saveProject: () => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  goBackToProjects: () => void;
  reset: () => void;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;

export const useStore = create<AppState>((set, get) => ({
  authenticated: IS_DEMO || !!localStorage.getItem('token'),
  initialized: null,
  nickname: IS_DEMO ? '访客' : localStorage.getItem('nickname') || '',
  view: 'projects',

  currentPhase: 1,
  panelOpen: true,
  flowchart: null,
  branchQuestions: [],
  aiStreaming: false,
  streamContent: '',

  projectId: null,
  projectTitle: '',
  projects: [],
  rawInput: '',

  setAuthenticated: (v) => set({ authenticated: v }),
  setInitialized: (v) => set({ initialized: v }),
  setNickname: (n) => set({ nickname: n }),
  setView: (v) => set({ view: v }),
  setCurrentPhase: (n) => {
    set({ currentPhase: n });
    get().saveProject();
  },
  togglePanel: () => set((s) => ({ panelOpen: !s.panelOpen })),
  setPanelOpen: (v) => set({ panelOpen: v }),
  setFlowchart: (fc) => {
    set({ flowchart: fc });
    debouncedSave(get);
  },
  setBranchQuestions: (qs) => {
    set({ branchQuestions: qs });
    debouncedSave(get);
  },
  answerQuestion: (qId, answer) => {
    set((s) => ({
      branchQuestions: s.branchQuestions.map((q) =>
        q.id === qId ? { ...q, answer, excluded: false } : q
      ),
    }));
    debouncedSave(get);
  },
  excludeQuestion: (qId) => {
    set((s) => ({
      branchQuestions: s.branchQuestions.map((q) =>
        q.id === qId ? { ...q, excluded: true, answer: undefined } : q
      ),
    }));
    debouncedSave(get);
  },
  setAiStreaming: (v) => set({ aiStreaming: v }),
  setStreamContent: (s) => set({ streamContent: s }),
  appendStreamContent: (s) => set((st) => ({ streamContent: st.streamContent + s })),
  setProjectId: (id) => set({ projectId: id }),
  setProjectTitle: (t) => set({ projectTitle: t }),
  setProjects: (p) => set({ projects: p }),
  setRawInput: (s) => set({ rawInput: s }),

  loadProjects: async () => {
    try {
      const data = await api.get<{ projects: Project[] }>('/projects');
      set({ projects: data.projects });
    } catch (e) {
      console.error('Failed to load projects:', e);
    }
  },

  createProject: async (title, description, scenario) => {
    const data = await api.post<{ project: any }>('/projects', { title, description, scenario });
    return data.project.id;
  },

  loadProject: async (id) => {
    const data = await api.get<{ project: any }>(`/projects/${id}`);
    const p = data.project;
    let flowchart = null;
    let branchQuestions: BranchQuestion[] = [];

    if (p.flowchart_data) {
      try { flowchart = typeof p.flowchart_data === 'string' ? JSON.parse(p.flowchart_data) : p.flowchart_data; } catch { /* ignore */ }
    }
    if (p.branch_answers) {
      try { branchQuestions = typeof p.branch_answers === 'string' ? JSON.parse(p.branch_answers) : p.branch_answers; } catch { /* ignore */ }
    }

    set({
      projectId: p.id,
      projectTitle: p.title,
      currentPhase: p.phase || 1,
      flowchart,
      branchQuestions,
      rawInput: p.raw_input || '',
      aiStreaming: false,
      streamContent: '',
      panelOpen: true,
      view: 'editor',
    });
  },

  saveProject: async () => {
    const { projectId, flowchart, branchQuestions, currentPhase, projectTitle, rawInput } = get();
    if (!projectId) return;
    try {
      await api.put(`/projects/${projectId}`, {
        title: projectTitle,
        flowchart_data: flowchart,
        branch_answers: branchQuestions,
        phase: currentPhase,
        raw_input: rawInput,
      });
    } catch (e) {
      console.error('Auto-save failed:', e);
    }
  },

  deleteProject: async (id) => {
    await api.delete(`/projects/${id}`);
    set((s) => ({ projects: s.projects.filter(p => p.id !== id) }));
  },

  goBackToProjects: () => {
    const s = get();
    if (s.projectId) s.saveProject();
    set({
      view: 'projects',
      projectId: null,
      projectTitle: '',
      currentPhase: 1,
      flowchart: null,
      branchQuestions: [],
      rawInput: '',
      aiStreaming: false,
      streamContent: '',
    });
  },

  reset: () =>
    set({
      currentPhase: 1,
      flowchart: null,
      branchQuestions: [],
      rawInput: '',
      aiStreaming: false,
      streamContent: '',
      projectId: null,
      projectTitle: '',
    }),
}));

function debouncedSave(get: () => AppState) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { get().saveProject(); }, 2000);
}
