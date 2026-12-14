import { FlowNode } from '../stores/useStore';

interface Props {
  node: FlowNode;
  size?: number;
}

export default function DiamondNode({ node, size = 88 }: Props) {
  const wrapSize = size + 42;
  return (
    <div className="fc-diamond-wrap" style={{ width: wrapSize, height: wrapSize }}>
      <div className="fc-diamond" style={{ width: size, height: size }}>
        <div className="fc-diamond-text">
          {node.label}
          {node.detail && <div className="fc-diamond-sub">{node.detail}</div>}
        </div>
      </div>
    </div>
  );
}
