import { useEffect, useState, useRef, useCallback } from 'react';
import { useStore, FlowNode } from '../../stores/useStore';
import { streamPost } from '../../api/client';
import { IS_DEMO } from '../../demo/flag';

export default function Phase3UI() {
  const { flowchart, setFlowchart, setCurrentPhase, currentPhase, branchQuestions, aiStreaming, setAiStreaming } = useStore();
  const [loaded, setLoaded] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  useEffect(() => {
    if (loaded || !flowchart || aiStreaming) return;
    const hasUi = flowchart.nodes.some(n => n.uiType);
    if (hasUi) { setLoaded(true); return; }

    setLoaded(true);
    setAiStreaming(true);

    streamPost(
      '/ai/gen-ui',
      { flowchart },
      () => {},
      (fullContent) => {
        try {
          const cleaned = fullContent.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
          const parsed = JSON.parse(cleaned);
          if (parsed.nodeUiDescriptions && flowchart) {
            const updated = { ...flowchart, nodes: flowchart.nodes.map(n => {
              const desc = parsed.nodeUiDescriptions.find((d: any) => d.nodeId === n.id);
              return desc ? { ...n, uiType: desc.uiType, uiDesc: desc.uiDesc } : n;
            })};
            setFlowchart(updated);
          }
        } catch (e) {
          console.error('Failed to parse UI descriptions:', e);
        }
        setAiStreaming(false);
      },
      (error) => {
        console.error('UI generation error:', error);
        setAiStreaming(false);
      }
    );
  }, [flowchart, loaded, aiStreaming, setFlowchart, setAiStreaming]);

  if (!flowchart) return null;
  const nodes = flowchart.nodes.filter(n => n.type !== 'decision');

  const handleGenerateFull = async () => {
    setGenerating(true);
    setAiStreaming(true);

    const branchAnswers = branchQuestions
      .filter(q => q.answer && !q.excluded)
      .map(q => `${q.question}: ${q.answer}`)
      .join('\n');

    const uiDescriptions = flowchart.nodes
      .filter(n => n.uiType)
      .map(n => `${n.label}: ${n.uiType} - ${n.uiDesc || ''}`)
      .join('\n');

    await streamPost(
      '/ai/generate-full',
      {
        baseFlow: JSON.stringify(flowchart),
        branchAnswers: branchAnswers || '无补充',
        uiDescriptions: uiDescriptions || '无补充',
      },
      () => {},
      (fullContent) => {
        try {
          const cleaned = fullContent.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
          setFlowchart(JSON.parse(cleaned));
          setCurrentPhase(4);
        } catch (e) {
          console.error('Failed to parse final flowchart:', e);
          alert('AI 返回的格式无法解析，请重试');
        }
        setGenerating(false);
        setAiStreaming(false);
      },
      (error) => {
        alert('AI 调用失败: ' + error);
        setGenerating(false);
        setAiStreaming(false);
      }
    );
  };

  return (
    <div className="phase-content">
      {aiStreaming && !generating ? (
        <div className="ai-loading">
          <span className="loading-spinner" />
          <p>AI 正在生成界面形态描述...</p>
        </div>
      ) : (
        <>
          <div className="node-list">
            {nodes.map((node, i) => (
              <div
                key={node.id}
                className={`node-item ${selectedIdx === i ? 'selected' : ''} ${node.uiType ? 'filled' : ''}`}
                onClick={() => setSelectedIdx(i)}
              >
                <span className="node-name">{node.label}</span>
                <span className={`node-badge ${node.uiType ? 'done' : ''}`}>
                  {node.uiType || '待补充'}
                </span>
              </div>
            ))}
          </div>

          {selectedIdx !== null && (
            <NodeEditor
              key={nodes[selectedIdx].id}
              node={nodes[selectedIdx]}
              onSave={(updated) => {
                setFlowchart({
                  ...flowchart,
                  nodes: flowchart.nodes.map(n => n.id === updated.id ? updated : n),
                });
                setSelectedIdx(null);
              }}
              onCancel={() => setSelectedIdx(null)}
            />
          )}

          <div className="btn-row" style={{ marginTop: 16 }}>
            <button className="btn btn-primary" onClick={handleGenerateFull} disabled={generating}>
              {generating ? (
                <><span className="loading-spinner small" />正在生成最终流程图...</>
              ) : currentPhase >= 4 ? '重新生成最终流程图' : '生成最终流程图'}
            </button>
          </div>
          {IS_DEMO && (
            <div className="input-hint">
              演示版：最终流程图会按你在「场景分支」里的选择合入对应分支，并保留你上传的截图；未上传截图的节点使用示意线框图。
            </div>
          )}
        </>
      )}
    </div>
  );
}

function NodeEditor({ node, onSave, onCancel }: {
  node: FlowNode;
  onSave: (node: FlowNode) => void;
  onCancel: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [uiType, setUiType] = useState(node.uiType || '');
  const [uiDesc, setUiDesc] = useState(node.uiDesc || '');
  const [screenshot, setScreenshot] = useState(node.screenshot || '');
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const uploadZoneRef = useRef<HTMLDivElement>(null);

  const UI_TYPES = ['悬浮入口', '底部弹窗', '居中弹窗', '全屏页面', '后台逻辑', 'Toast提示'];
  const hasAiPrefill = !!node.uiType || !!node.uiDesc;

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => setScreenshot(e.target?.result as string);
    reader.readAsDataURL(file);
  }, []);

  useEffect(() => {
    uploadZoneRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file) handleFile(file);
          return;
        }
      }
    };
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [handleFile]);

  const handleClipboardRead = async () => {
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imageType = item.types.find(t => t.startsWith('image/'));
        if (imageType) {
          const blob = await item.getType(imageType);
          handleFile(new File([blob], 'clipboard.png', { type: imageType }));
          return;
        }
      }
      alert('剪贴板中没有图片');
    } catch {
      uploadZoneRef.current?.focus();
      alert('无法读取剪贴板，请先复制图片后重试，或点击上传文件');
    }
  };

  return (
    <div className="node-editor fade-in" ref={editorRef} tabIndex={-1}>
      <div className="node-editor-header">
        <h4>{node.label}</h4>
        {hasAiPrefill && <span className="ai-badge">AI 预填</span>}
      </div>

      {/* AI prefill display */}
      {hasAiPrefill && (
        <div className="detail-field">
          {node.uiType && (
            <div className="ai-prefill">
              <span className="ai-prefill-icon">AI</span>
              <div className="ai-prefill-content">
                <div className="ai-prefill-label">界面类型</div>
                <div>{uiType}</div>
              </div>
            </div>
          )}
          {node.uiDesc && (
            <div className="ai-prefill" style={{ marginTop: 6 }}>
              <span className="ai-prefill-icon">AI</span>
              <div className="ai-prefill-content">
                <div className="ai-prefill-label">界面描述</div>
                <div>{editing ? uiDesc : node.uiDesc}</div>
              </div>
            </div>
          )}
          {!editing && (
            <div style={{ marginTop: 6 }}>
              <button
                className="btn btn-ghost"
                style={{ border: '1px solid var(--border)', fontSize: 11, height: 26 }}
                onClick={() => setEditing(true)}
              >
                修改预填内容
              </button>
            </div>
          )}
        </div>
      )}

      {/* Edit area — always shown if no AI prefill, toggled otherwise */}
      {(editing || !hasAiPrefill) && (
        <div className="detail-field" style={{ marginTop: hasAiPrefill ? 8 : 0 }}>
          <div className="form-group">
            <label className="detail-label">界面类型</label>
            <div className="type-options">
              {UI_TYPES.map(t => (
                <span key={t} className={`type-opt ${uiType === t ? 'selected' : ''}`} onClick={() => setUiType(t)}>
                  {t}
                </span>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="detail-label">界面描述</label>
            <textarea value={uiDesc} onChange={e => setUiDesc(e.target.value)} rows={3} />
          </div>
          {hasAiPrefill && (
            <button
              className="btn btn-primary btn-sm"
              style={{ marginTop: 4 }}
              onClick={() => setEditing(false)}
            >
              应用修改
            </button>
          )}
        </div>
      )}

      {/* Screenshot upload */}
      <div className="detail-field" style={{ marginTop: 10 }}>
        <label className="detail-label">设计稿 / 截图（{navigator.platform.includes('Mac') ? 'Cmd' : 'Ctrl'}+V 粘贴）</label>
        <div
          ref={uploadZoneRef}
          className={`upload-zone ${screenshot ? 'has-image' : ''} ${dragOver ? 'drag-over' : ''}`}
          tabIndex={0}
          style={{ outline: 'none' }}
          onClick={() => { if (!screenshot) uploadZoneRef.current?.focus(); }}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]);
          }}
        >
          {screenshot ? (
            <>
              <img src={screenshot} alt="preview" />
              <button
                className="upload-remove"
                onClick={(e) => { e.stopPropagation(); setScreenshot(''); }}
              >×</button>
            </>
          ) : (
            <div style={{ padding: '8px 0', textAlign: 'center' }}>
              <svg width="28" height="28" viewBox="0 0 32 32" fill="none" style={{ marginBottom: 4, opacity: 0.35 }}>
                <rect x="4" y="4" width="24" height="24" rx="4" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2"/>
                <path d="M12 20l4-5 3 3.5 2-2 3 3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <br />
              <span style={{ fontSize: 12, opacity: 0.6 }}>{navigator.platform.includes('Mac') ? 'Cmd' : 'Ctrl'}+V 粘贴截图 / 拖拽文件</span>
              <br />
              <span style={{ display: 'inline-flex', gap: 8, marginTop: 8 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ fontSize: 11, border: '1px solid var(--border)' }}
                  onClick={(e) => { e.stopPropagation(); handleClipboardRead(); }}
                >
                  📋 从剪贴板粘贴
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ fontSize: 11, border: '1px solid var(--border)' }}
                  onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                >
                  📁 选择文件
                </button>
              </span>
            </div>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }}
        />
      </div>

      <div className="btn-row">
        <button className="btn btn-primary btn-sm" onClick={() => onSave({ ...node, uiType, uiDesc, screenshot })}>
          确认
        </button>
        <button className="btn btn-ghost btn-sm" onClick={onCancel}>取消</button>
      </div>
    </div>
  );
}
