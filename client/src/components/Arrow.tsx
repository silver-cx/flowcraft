interface Props {
  width?: number;
  label?: string;
  condition?: string;
}

export default function Arrow({ width = 32, label, condition }: Props) {
  const color = condition === 'yes' ? 'var(--green)' : condition === 'no' ? 'var(--red)' : '#bbb';
  return (
    <div className="fc-arrow">
      <svg width={width} height="20">
        <line x1="0" y1="10" x2={width - 8} y2="10" stroke={color} strokeWidth="1.5" />
        <polygon points={`${width - 8},6 ${width},10 ${width - 8},14`} fill={color} />
      </svg>
      {label && (
        <span className={`fc-arrow-label top ${condition || ''}`}>{label}</span>
      )}
    </div>
  );
}
