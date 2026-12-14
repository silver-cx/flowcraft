import { useEffect, useState } from 'react';
import { useStore, Project } from '../stores/useStore';
import { clearToken, api } from '../api/client';
import { IS_DEMO } from '../demo/flag';
import { SCENARIOS } from '../demo/scenarios';
import { resetDemo } from '../demo/mockBackend';

const PHASE_LABELS = ['', '流程梳理', '分支补充', 'UI 描述', '已完成'];

function timeAgo(dateStr: string): string {
  const d = new Date(dateStr + 'Z');
  const now = Date.now();
  const diff = now - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '刚刚';
  if (mins < 60) return `${mins} 分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;
  return d.toLocaleDateString('zh-CN');
}

export default function ProjectList() {
  const { nickname, projects, loadProjects, createProject, loadProject, deleteProject, setAuthenticated, setNickname, setView } = useStore();
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);
  const [scenario, setScenario] = useState(SCENARIOS[0].id);

  useEffect(() => { loadProjects(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      const id = await createProject(newTitle.trim(), newDesc.trim(), IS_DEMO ? scenario : undefined);
      setShowCreate(false);
      setNewTitle('');
      setNewDesc('');
      await loadProject(id);
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent, project: Project) => {
    e.stopPropagation();
    if (!confirm(`确认删除项目「${project.title}」？此操作不可撤销。`)) return;
    await deleteProject(project.id);
  };

  const [showSettings, setShowSettings] = useState(false);
  const [newApiKey, setNewApiKey] = useState('');
  const [settingsMsg, setSettingsMsg] = useState('');
  const [savingKey, setSavingKey] = useState(false);

  const handleLogout = () => {
    clearToken();
    localStorage.removeItem('nickname');
    setAuthenticated(false);
    setNickname('');
    setView('projects');
  };

  const handleUpdateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newApiKey.trim()) { setSettingsMsg('请输入 API Key'); return; }
    setSavingKey(true);
    setSettingsMsg('');
    try {
      await api.post('/auth/update-key', { apiKey: newApiKey.trim() });
      setSettingsMsg('API Key 更新成功');
      setNewApiKey('');
      setTimeout(() => setShowSettings(false), 1000);
    } catch (err: any) {
      setSettingsMsg(err.message || '更新失败');
    } finally {
      setSavingKey(false);
    }
  };

  return (
    <div className="project-list-page">
      <header className="project-list-header">
        <div className="project-list-header-left">
          <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
            <rect x="2" y="2" width="28" height="28" rx="6" fill="#e6f4ff" stroke="#1677ff" strokeWidth="1.5"/>
            <path d="M10 16h12M14 12l-4 4 4 4M18 12l4 4-4 4" stroke="#1677ff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span className="project-list-brand">FlowCraft</span>
        </div>
        <div className="project-list-header-right">
          {IS_DEMO ? (
            <button className="btn btn-ghost btn-sm" onClick={() => { if (confirm('恢复为初始示例？你在演示中的改动会被清空。')) { resetDemo(); loadProjects(); } }}>
              恢复示例
            </button>
          ) : (<>
          <button className="btn btn-ghost btn-sm" onClick={() => { setShowSettings(true); setSettingsMsg(''); setNewApiKey(''); }} title="设置">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6.8 1.6h2.4l.3 1.7.8.3 1.4-1 1.7 1.7-1 1.4.3.8 1.7.3v2.4l-1.7.3-.3.8 1 1.4-1.7 1.7-1.4-1-.8.3-.3 1.7H6.8l-.3-1.7-.8-.3-1.4 1-1.7-1.7 1-1.4-.3-.8-1.7-.3V6.8l1.7-.3.3-.8-1-1.4 1.7-1.7 1.4 1 .8-.3.3-1.7z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/><circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.2"/></svg>
            设置
          </button>
          </>)}
          <span className="project-list-nickname">{nickname}</span>
          {!IS_DEMO && <button className="btn btn-ghost btn-sm" onClick={handleLogout}>退出</button>}
        </div>
      </header>

      <main className="project-list-main">
        <div className="project-list-welcome">
          <h1>Hi, {nickname}</h1>
          <p>{IS_DEMO ? '这是 FlowCraft 的演示版：用自然语言描述业务流程，AI 引导你补全主流程分支和界面形态，生成可评审的流程图。打开示例项目开始体验。' : `你有 ${projects.length} 个项目`}</p>
        </div>

        <div className="project-list-actions">
          <button className="btn btn-primary" onClick={() => { setShowCreate(true); if (IS_DEMO) { setScenario(SCENARIOS[0].id); setNewTitle(SCENARIOS[0].title); } }}>+ 新建项目</button>
        </div>

        {projects.length === 0 ? (
          <div className="project-list-empty">
            <p>还没有项目，点击上方按钮创建第一个吧</p>
          </div>
        ) : (
          <div className="project-grid">
            {projects.map((p) => (
              <div className="project-card" key={p.id} onClick={() => loadProject(p.id)}>
                <div className="project-card-header">
                  <h3 className="project-card-title">{p.title}</h3>
                  <button className="project-card-delete" onClick={(e) => handleDelete(e, p)} title="删除项目">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
                  </button>
                </div>
                <p className="project-card-desc">{p.description || '暂无描述'}</p>
                <div className="project-card-footer">
                  <span className="project-card-phase">{p.phase >= 4 ? PHASE_LABELS[4] : `Phase ${p.phase} · ${PHASE_LABELS[p.phase] || ''}`}</span>
                  <span className="project-card-time">{timeAgo(p.updated_at)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {showSettings && (
        <div className="modal-overlay" onClick={() => setShowSettings(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>平台设置</h2>
            </div>
            <form onSubmit={handleUpdateApiKey} className="modal-form">
              <div className="form-group">
                <label>更新 DeepSeek API Key</label>
                <input type="password" value={newApiKey} onChange={e => setNewApiKey(e.target.value)} placeholder="sk-..." autoFocus />
                <span className="form-hint">从 <a href="https://platform.deepseek.com/api_keys" target="_blank" rel="noreferrer">platform.deepseek.com</a> 获取</span>
              </div>
              {settingsMsg && <div className={settingsMsg.includes('成功') ? 'form-success' : 'form-error'}>{settingsMsg}</div>}
              <div className="btn-row" style={{ justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowSettings(false)}>取消</button>
                <button type="submit" className="btn btn-primary" disabled={savingKey || !newApiKey.trim()}>
                  {savingKey ? '保存中...' : '保存'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>新建项目</h2>
            </div>
            <form onSubmit={handleCreate} className="modal-form">
              {IS_DEMO && (
                <div className="form-group">
                  <label>选择示例场景</label>
                  <div className="type-options">
                    {SCENARIOS.map(sc => (
                      <span
                        key={sc.id}
                        className={`type-opt ${scenario === sc.id ? 'selected' : ''}`}
                        onClick={() => { setScenario(sc.id); setNewTitle(sc.title); }}
                      >
                        {sc.title}
                      </span>
                    ))}
                  </div>
                  <span className="form-hint">演示版的 AI 回复为预录内容，流程描述会预填为所选场景</span>
                </div>
              )}
              <div className="form-group">
                <label>项目名称</label>
                <input type="text" value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="例如：用户注册流程" autoFocus />
              </div>
              <div className="form-group">
                <label>简要描述（可选）</label>
                <input type="text" value={newDesc} onChange={e => setNewDesc(e.target.value)} placeholder="一句话描述这个项目" />
              </div>
              <div className="btn-row" style={{ justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>取消</button>
                <button type="submit" className="btn btn-primary" disabled={creating || !newTitle.trim()}>
                  {creating ? '创建中...' : '创建并进入'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
