import { useStore } from '../stores/useStore';
import Phase1Input from './phases/Phase1Input';
import Phase2Branch from './phases/Phase2Branch';
import Phase3UI from './phases/Phase3UI';

const PHASE_INFO: Record<number, { title: string; desc: string }> = {
  1: { title: 'Step 1 · 描述你的业务流程', desc: '用自然语言描述完整的业务流程，AI 会自动解析并生成初始流程骨架' },
  2: { title: 'Step 2 · 补充场景分支', desc: 'AI 识别出以下可能遗漏的分支场景，逐一确认或跳过' },
  3: { title: 'Step 3 · 补充界面形态', desc: 'AI 已预填各节点的界面描述，确认或修改后生成最终流程图' },
  4: { title: '流程图已生成', desc: '可导出图片或 HTML；修改界面形态后可重新生成' },
};

export default function FloatingPanel() {
  const { currentPhase, panelOpen, togglePanel } = useStore();
  const info = PHASE_INFO[currentPhase] || PHASE_INFO[1];

  return (
    <>
      <div
        className={`panel-toggle at-left ${!panelOpen ? 'shifted' : ''}`}
        onClick={togglePanel}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path
            d={panelOpen ? 'M10 4L6 8l4 4' : 'M6 4l4 4-4 4'}
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className={`floating-panel ${!panelOpen ? 'collapsed' : ''}`}>
        <div className="panel-header">
          <div className="panel-title">{info.title}</div>
          <div className="panel-desc">{info.desc}</div>
        </div>
        <div className="panel-body">
          {currentPhase === 1 && <Phase1Input />}
          {currentPhase === 2 && <Phase2Branch />}
          {currentPhase >= 3 && <Phase3UI />}
        </div>
      </div>
    </>
  );
}
