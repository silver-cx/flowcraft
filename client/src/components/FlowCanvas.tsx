import { useEffect, useRef, useCallback, useState } from 'react';
import { useStore, FlowNode, FlowEdge, FlowChart } from '../stores/useStore';
import NodeCard from './NodeCard';
import DiamondNode from './DiamondNode';
import Arrow from './Arrow';
import { toPng } from 'html-to-image';

export default function FlowCanvas() {
  const { flowchart, currentPhase, aiStreaming, streamContent, panelOpen } = useStore();
  const containerRef = useRef<HTMLDivElement>(null);
  const fcRef = useRef<HTMLDivElement>(null);

  const panelW = 400;
  const panelGap = 32;

  const autoFit = useCallback(() => {
    const container = containerRef.current;
    const fc = fcRef.current;
    if (!container || !fc) return;

    fc.style.transform = 'none';
    fc.style.transformOrigin = 'top left';

    requestAnimationFrame(() => {
      const padX = 80;
      const padY = 60;
      const offsetLeft = panelOpen ? panelW + panelGap : 0;
      const availW = container.clientWidth - padX - offsetLeft;
      const availH = container.clientHeight - padY;
      const natW = fc.scrollWidth;
      const natH = fc.scrollHeight;

      if (natW <= 0 || natH <= 0) return;

      const scaleX = natW > availW ? availW / natW : 1;
      const scaleY = natH > availH ? availH / natH : 1;
      const s = Math.max(Math.min(scaleX, scaleY, 1), 0.25);
      fc.style.transform = s < 1 ? `scale(${s.toFixed(3)})` : 'none';
    });
  }, [panelOpen]);

  useEffect(() => {
    autoFit();
    window.addEventListener('resize', autoFit);
    return () => window.removeEventListener('resize', autoFit);
  }, [autoFit, flowchart]);

  useEffect(() => {
    const timer = setTimeout(autoFit, 100);
    return () => clearTimeout(timer);
  }, [flowchart, autoFit]);

  const showExport = flowchart && currentPhase === 4;

  return (
    <div className="flowchart-canvas" ref={containerRef} style={{ paddingLeft: panelOpen ? panelW + panelGap : 40 }}>
      {!flowchart && !aiStreaming && (
        <div className="fc-empty">
          <svg width="72" height="72" viewBox="0 0 64 64" fill="none" style={{ marginBottom: 16, opacity: 0.4 }}>
            <rect x="8" y="8" width="48" height="48" rx="8" stroke="#bbb" strokeWidth="2" strokeDasharray="4 3" />
            <path d="M24 28h16M28 34h8" stroke="#bbb" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>等待流程输入</div>
          <div style={{ fontSize: 13 }}>在左侧面板输入业务流程描述，AI 将自动生成流程图</div>
        </div>
      )}

      {aiStreaming && !flowchart && (
        <div className="fc-empty">
          <span className="loading-spinner" />
          <pre style={{ marginTop: 16, fontSize: 12, maxWidth: 600, whiteSpace: 'pre-wrap', color: '#666', textAlign: 'left' }}>
            {streamContent || '等待 AI 响应...'}
          </pre>
        </div>
      )}

      {flowchart && (
        <div className="fc" ref={fcRef}>
          <div className="fc-title">{flowchart.title}</div>
          <div className="fc-subtitle">{flowchart.subtitle}</div>
          <FlowRenderer flowchart={flowchart} />
          <div className="fc-legend">
            <div className="fc-legend-item"><div className="fc-legend-dot" style={{ background: 'var(--accent-light)', borderColor: 'var(--accent)' }} />起始节点</div>
            <div className="fc-legend-item"><div className="fc-legend-dot" style={{ background: '#fff', borderColor: 'var(--border2)' }} />操作节点</div>
            <div className="fc-legend-item"><div className="fc-legend-dot" style={{ background: 'var(--orange-light)', borderColor: 'var(--orange)' }} />决策节点</div>
            <div className="fc-legend-item"><div className="fc-legend-dot" style={{ background: 'var(--green-light)', borderColor: 'var(--green)' }} />完成节点</div>
          </div>
        </div>
      )}

      {showExport && <ExportBar fcRef={fcRef} title={flowchart.title} />}
    </div>
  );
}

function ExportBar({ fcRef, title }: { fcRef: React.RefObject<HTMLDivElement | null>; title: string }) {
  const [exporting, setExporting] = useState('');

  const fileName = (title || 'flowchart').replace(/[/\\?%*:|"<>]/g, '_');

  const exportPng = async () => {
    const fc = fcRef.current;
    const container = fc?.parentElement;
    if (!fc || !container || exporting) return;
    setExporting('png');

    const origFcTransform = fc.style.transform;
    const origContainerOverflow = container.style.overflow;
    const origContainerPosition = container.style.position;
    const origContainerWidth = container.style.width;
    const origContainerHeight = container.style.height;
    const origBodyOverflow = document.body.style.overflow;

    fc.style.transform = 'none';
    container.style.overflow = 'visible';
    container.style.position = 'relative';
    container.style.width = 'auto';
    container.style.height = 'auto';
    document.body.style.overflow = 'visible';

    try {
      await new Promise(r => setTimeout(r, 150));

      const width = fc.scrollWidth + 80;
      const height = fc.scrollHeight + 60;
      const dataUrl = await toPng(fc, {
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        cacheBust: true,
        width,
        height,
        style: { padding: '30px 40px', width: `${width}px`, height: `${height}px` },
      });
      const link = document.createElement('a');
      link.download = `${fileName}.png`;
      link.href = dataUrl;
      link.click();
    } catch (e) {
      console.error('Export PNG failed:', e);
      alert('导出图片失败，请重试');
    } finally {
      fc.style.transform = origFcTransform;
      container.style.overflow = origContainerOverflow;
      container.style.position = origContainerPosition;
      container.style.width = origContainerWidth;
      container.style.height = origContainerHeight;
      document.body.style.overflow = origBodyOverflow;
      setExporting('');
    }
  };

  const collectCssText = (): string => {
    const rules: string[] = [];
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        for (const rule of Array.from(sheet.cssRules)) {
          rules.push(rule.cssText);
        }
      } catch { /* cross-origin */ }
    }
    return rules.join('\n');
  };

  const exportHtml = () => {
    const fc = fcRef.current;
    if (!fc || exporting) return;
    setExporting('html');

    try {
      const origTransform = fc.style.transform;
      fc.style.transform = 'none';
      const content = fc.outerHTML;
      fc.style.transform = origTransform;

      const cssText = collectCssText();

      const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title || 'FlowCraft 流程图'}</title>
<style>
${cssText}
</style>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html { font-size: 14px; height: auto !important; overflow: auto !important; }
  body {
    margin: 0 !important;
    padding: 40px 60px !important;
    background: #fff !important;
    height: auto !important;
    min-height: 100vh;
    overflow: auto !important;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  }
  .fc {
    transform: none !important;
    position: relative !important;
  }
  .fc-flow {
    flex-wrap: nowrap !important;
  }
</style>
</head>
<body>
${content}
</body>
</html>`;

      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const link = document.createElement('a');
      link.download = `${fileName}.html`;
      link.href = URL.createObjectURL(blob);
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (e) {
      console.error('Export HTML failed:', e);
      alert('导出 HTML 失败，请重试');
    } finally {
      setExporting('');
    }
  };

  return (
    <div className="export-bar">
      <button className="btn btn-primary btn-sm" onClick={exportPng} disabled={!!exporting}>
        {exporting === 'png' ? (
          <><span className="loading-spinner small" />导出中...</>
        ) : (
          <>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M2 11v2a1 1 0 001 1h10a1 1 0 001-1v-2M8 2v8M5 7l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            导出图片
          </>
        )}
      </button>
      <button className="btn btn-secondary btn-sm" onClick={exportHtml} disabled={!!exporting}>
        {exporting === 'html' ? (
          <><span className="loading-spinner small" />导出中...</>
        ) : (
          <>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M5 3L1 8l4 5M11 3l4 5-4 5M9 2L7 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            导出 HTML
          </>
        )}
      </button>
    </div>
  );
}

/* ─── Flow Renderer ─── */

function FlowRenderer({ flowchart }: { flowchart: FlowChart }) {
  const { nodes, edges } = flowchart;

  const startNodes = nodes.filter(n => {
    const hasIncoming = edges.some(e => e.to === n.id);
    return n.type === 'start' || (!hasIncoming && n.type !== 'decision');
  });

  const startNode = startNodes[0] || nodes[0];
  if (!startNode) return null;

  return (
    <div className="fc-flow" style={{ alignItems: 'center' }}>
      <RenderChain nodeId={startNode.id} nodes={nodes} edges={edges} visited={new Set()} />
    </div>
  );
}

function RenderChain({ nodeId, nodes, edges, visited: visitedBefore }: {
  nodeId: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
  visited: Set<string>;
}) {
  if (visitedBefore.has(nodeId)) {
    const refNode = nodes.find(n => n.id === nodeId);
    if (!refNode) return null;
    return <MergeBackIndicator node={refNode} />;
  }
  // 复制一份再改：渲染时不能改动传进来的数据，否则开发模式下的二次渲染会漏画节点
  const visited = new Set(visitedBefore).add(nodeId);

  const node = nodes.find(n => n.id === nodeId);
  if (!node) return null;

  const outEdges = edges.filter(e => e.from === nodeId);

  if (node.type === 'decision') {
    const yesEdge = outEdges.find(e => e.condition === 'yes');
    const noEdge = outEdges.find(e => e.condition === 'no');

    const yesBranchVisited = new Set(visited);
    if (yesEdge) {
      collectReachable(yesEdge.to, nodes, edges, yesBranchVisited);
    }

    return (
      <>
        <DiamondNode node={node} />
        <div className="fc-fork">
          {yesEdge && (
            <div className="fc-fork-branch">
              <svg width="24" height="2" style={{ flexShrink: 0 }}>
                <line x1="0" y1="1" x2="24" y2="1" stroke="var(--green)" strokeWidth="1.5" />
              </svg>
              <span className="fc-fork-tag yes">{yesEdge.label || '是'}</span>
              <Arrow width={20} />
              <RenderChain nodeId={yesEdge.to} nodes={nodes} edges={edges} visited={new Set(visited)} />
            </div>
          )}
          {noEdge && (
            <div className="fc-fork-branch">
              <svg width="24" height="2" style={{ flexShrink: 0 }}>
                <line x1="0" y1="1" x2="24" y2="1" stroke="var(--red)" strokeWidth="1.5" />
              </svg>
              <span className="fc-fork-tag no">{noEdge.label || '否'}</span>
              <Arrow width={20} />
              <RenderChain nodeId={noEdge.to} nodes={nodes} edges={edges} visited={yesBranchVisited} />
            </div>
          )}
        </div>
      </>
    );
  }

  if (outEdges.length > 1) {
    const branchColors = ['#2563eb', '#0d9488', '#d97706', '#7c3aed', '#e11d48'];
    const prevBranchVisited = new Set(visited);

    return (
      <>
        <NodeCard node={node} />
        <div className="fc-fork">
          {outEdges.map((edge, i) => {
            const color = branchColors[i % branchColors.length];
            const branchVisited = i < outEdges.length - 1 ? new Set(visited) : prevBranchVisited;
            if (i < outEdges.length - 1) {
              collectReachable(edge.to, nodes, edges, prevBranchVisited);
            }
            return (
              <div className="fc-fork-branch" key={edge.to}>
                <svg width="24" height="2" style={{ flexShrink: 0 }}>
                  <line x1="0" y1="1" x2="24" y2="1" stroke={color} strokeWidth="1.5" />
                </svg>
                <span className="fc-fork-tag choice" style={{ borderColor: color, color }}>{edge.label || `路径${i + 1}`}</span>
                <Arrow width={20} />
                <RenderChain nodeId={edge.to} nodes={nodes} edges={edges} visited={branchVisited} />
              </div>
            );
          })}
        </div>
      </>
    );
  }

  const nextEdge = outEdges[0];

  return (
    <>
      <NodeCard node={node} />
      {nextEdge && (
        <>
          <Arrow width={36} label={nextEdge.label} condition={nextEdge.condition} />
          <RenderChain nodeId={nextEdge.to} nodes={nodes} edges={edges} visited={visited} />
        </>
      )}
    </>
  );
}

function collectReachable(nodeId: string, nodes: FlowNode[], edges: FlowEdge[], visited: Set<string>) {
  if (visited.has(nodeId)) return;
  visited.add(nodeId);
  const outEdges = edges.filter(e => e.from === nodeId);
  for (const edge of outEdges) {
    collectReachable(edge.to, nodes, edges, visited);
  }
}

function MergeBackIndicator({ node }: { node: FlowNode }) {
  return (
    <div className="fc-merge-back">
      <svg className="fc-merge-back-arrow" width="60" height="48" viewBox="0 0 60 48">
        <path d="M6 40 Q 6 8, 30 8 L 54 8" fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="4 3" markerEnd="url(#mbArrow)" />
        <defs>
          <marker id="mbArrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
            <path d="M0,0.5 L6,3.5 L0,6.5" fill="none" stroke="var(--accent)" strokeWidth="1.2" />
          </marker>
        </defs>
      </svg>
      <span className="fc-merge-back-label">↩ 回到「{node.label}」</span>
      <div className="fc-merge-back-node">
        <NodeCard node={node} />
      </div>
    </div>
  );
}
