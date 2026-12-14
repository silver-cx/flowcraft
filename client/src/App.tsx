import { useEffect } from 'react';
import { useStore } from './stores/useStore';
import { api } from './api/client';
import TopBar from './components/TopBar';
import FloatingPanel from './components/FloatingPanel';
import FlowCanvas from './components/FlowCanvas';
import SettingsModal from './components/SettingsModal';
import ProjectList from './components/ProjectList';
import { IS_DEMO } from './demo/flag';

function DemoBadge() {
  if (!IS_DEMO) return null;
  return <div className="demo-badge">演示版 · AI 回复为预录内容，数据仅保存在当前浏览器</div>;
}

export default function App() {
  const { authenticated, initialized, view, setInitialized, setNickname, setAuthenticated } = useStore();

  useEffect(() => {
    api.get<{ initialized: boolean }>('/auth/status')
      .then((data) => setInitialized(data.initialized))
      .catch(() => setInitialized(false));

    if (IS_DEMO) return;
    const savedNickname = localStorage.getItem('nickname');
    if (savedNickname) setNickname(savedNickname);
    if (localStorage.getItem('token')) setAuthenticated(true);
  }, []);

  if (initialized === null) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
        <p>加载中...</p>
      </div>
    );
  }

  if (!initialized || !authenticated) {
    return <SettingsModal />;
  }

  if (view === 'projects') {
    return <><ProjectList /><DemoBadge /></>;
  }

  return (
    <div className="app">
      <TopBar />
      <div className="main-area">
        <FlowCanvas />
        <FloatingPanel />
      </div>
      <DemoBadge />
    </div>
  );
}
