import { useState } from 'react';
import { useStore } from '../stores/useStore';

const STEPS = [
  { phase: 1, label: '流程描述' },
  { phase: 2, label: '场景分支' },
  { phase: 3, label: '界面形态' },
];

export default function TopBar() {
  const { currentPhase, setCurrentPhase, flowchart, reset, goBackToProjects, projectTitle, setProjectTitle, saveProject, nickname } = useStore();
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');

  const handleTitleClick = () => {
    setTitleDraft(projectTitle);
    setEditingTitle(true);
  };

  const handleTitleSave = () => {
    if (titleDraft.trim()) {
      setProjectTitle(titleDraft.trim());
      saveProject();
    }
    setEditingTitle(false);
  };

  return (
    <div className="topbar">
      <div className="logo">
        <button className="btn-back" onClick={goBackToProjects} title="返回项目列表">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M11 4L6 9l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <svg width="24" height="24" viewBox="0 0 32 32" fill="none">
          <rect x="2" y="2" width="28" height="28" rx="6" fill="#e6f4ff" stroke="#1677ff" strokeWidth="1.5"/>
          <path d="M10 16h12M14 12l-4 4 4 4" stroke="#1677ff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        {editingTitle ? (
          <input
            className="topbar-title-input"
            value={titleDraft}
            onChange={e => setTitleDraft(e.target.value)}
            onBlur={handleTitleSave}
            onKeyDown={e => { if (e.key === 'Enter') handleTitleSave(); if (e.key === 'Escape') setEditingTitle(false); }}
            autoFocus
          />
        ) : (
          <span className="topbar-project-title" onClick={handleTitleClick} title="点击编辑项目名称">
            {projectTitle || 'FlowCraft'}
          </span>
        )}
      </div>

      <div className="stepper">
        {STEPS.map((step, i) => (
          <div key={step.phase} style={{ display: 'flex', alignItems: 'center' }}>
            <div
              className={`step ${currentPhase === step.phase ? 'active' : ''} ${currentPhase > step.phase ? 'done' : ''}`}
              onClick={() => flowchart && step.phase <= currentPhase && setCurrentPhase(step.phase)}
              data-phase={step.phase}
            >
              <span className="step-num">
                {currentPhase > step.phase ? '✓' : step.phase}
              </span>
              <span className="step-label">{step.label}</span>
            </div>
            {i < STEPS.length - 1 && <span className="step-arrow">›</span>}
          </div>
        ))}
      </div>

      <div className="topbar-right">
        {flowchart && (
          <button className="btn btn-ghost btn-sm" onClick={() => { if (confirm('确认重新开始？当前项目数据会清空。')) reset(); }}>
            重新开始
          </button>
        )}
        <span className="topbar-nickname">{nickname}</span>
      </div>
    </div>
  );
}
