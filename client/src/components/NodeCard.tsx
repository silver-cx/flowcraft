import { FlowNode } from '../stores/useStore';

interface Props {
  node: FlowNode;
}

export default function NodeCard({ node }: Props) {
  const typeClass = node.type === 'start' ? 'start'
    : node.type === 'terminal' ? 'terminal'
    : node.type === 'decision' ? 'decision'
    : 'process';

  const hasScreenshot = !!node.screenshot;

  return (
    <div className={`fc-node ${hasScreenshot ? 'fc-node-with-img' : ''}`}>
      <div className={`fc-node-card ${typeClass}`}>
        <div className="fc-node-header">{node.label}</div>
        {hasScreenshot ? (
          <div className="fc-node-screenshot">
            <img src={node.screenshot} alt={node.label} />
          </div>
        ) : node.detail ? (
          <div className="fc-node-body">
            <div className="fc-node-body-inner">{node.detail}</div>
          </div>
        ) : null}
        {node.uiType && (
          <div className="fc-node-footer">{node.uiType}</div>
        )}
      </div>
    </div>
  );
}
