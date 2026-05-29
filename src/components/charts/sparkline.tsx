export function Sparkline({ values, color = "#43B8BA" }: { values: number[]; color?: string }) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * 100;
      const y = 36 - ((value - min) / (max - min || 1)) * 30;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg viewBox="0 0 100 40" className="h-16 w-full overflow-visible" role="img" aria-label="Trend chart">
      <defs>
        <linearGradient id="spark" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="#176A74" />
          <stop offset="100%" stopColor={color} />
        </linearGradient>
      </defs>
      <polyline fill="none" points={points} stroke="url(#spark)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" />
      <polyline fill="none" points={points} stroke={color} strokeLinecap="round" strokeLinejoin="round" strokeOpacity=".16" strokeWidth="10" />
    </svg>
  );
}
