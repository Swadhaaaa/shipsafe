import { useEffect, useId, useState } from 'react';
import { STATUS_COLORS } from './Status.jsx';

const HULL = 'M30 110H880C852 185 818 260 788 300H104C70 290 46 215 30 110Z';
const HOLD = { left: 92, width: 696, top: 176, height: 104 };
const MAX_SINK = 95;
const MAX_TILT = 4;

const FILLS = { verified: '#fbfdfd', done: '#a9c0ca', flooded: '#071f2e', skipped: '#0e3147', open: '#0e3147' };
const LABEL_FILLS = { verified: '#0e3147', done: '#0e3147', flooded: '#fbfdfd', skipped: '#8fabb8', open: '#c9d8de' };

// Places compartments side by side. A heavier check gets a wider compartment.
function layOut(compartments) {
  const total = compartments.reduce((sum, item) => sum + item.weight, 0);
  let x = HOLD.left;
  return compartments.map((item) => {
    const width = (item.weight / total) * HOLD.width;
    const placed = { ...item, x, width };
    x += width;
    return placed;
  });
}

// More flooded weight sinks the ship. Flooding at one end tilts it that way.
function getPosition(compartments) {
  const applicable = compartments.filter((item) => item.state !== 'skipped');
  const total = applicable.reduce((sum, item) => sum + item.weight, 0);
  const flooded = applicable.filter((item) => item.state === 'flooded');
  if (total === 0 || flooded.length === 0) return 'none';

  const sink = flooded.reduce((sum, item) => sum + item.weight, 0) / total;
  const pull = flooded.reduce((sum, item) => sum + item.weight * (item.x + item.width / 2 - 450), 0) / (total * 350);
  const tilt = Math.max(-MAX_TILT, Math.min(MAX_TILT, pull * 14));
  return `translateY(${sink * MAX_SINK}px) rotate(${tilt}deg)`;
}

export default function Ship({ name, compartments, status, showLabels = false }) {
  const clipId = useId();
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const holds = layOut(compartments);
  const flooded = holds.filter((item) => item.state === 'flooded').map((item) => item.label);
  const description = `${name}: ${flooded.length ? `flooded compartments are ${flooded.join(', ')}` : 'no flooded compartments'}`;
  const hullName = name.length > 34 ? `${name.slice(0, 33)}…` : name;

  return (
    <svg viewBox="0 0 900 400" className="ship" role="img" aria-label={description}>
      <clipPath id={clipId}><path d={HULL} /></clipPath>
      <g className="ship-body" style={{ transform: settled ? getPosition(holds) : 'none' }}>
        {/* Bridge, funnel and mast */}
        <path d="M92 110V62H118V34H214V62H246V110Z" fill="#fbfdfd" stroke="#0e3147" strokeWidth="3" />
        <path d="M128 46H204M104 78H234" stroke="#0e3147" strokeWidth="8" strokeDasharray="13 8" />
        <path d="M262 110V56H300V110Z" fill="#b92d23" />
        <path d="M262 56H300V68H262Z" fill="#0e3147" />
        <path d="M800 110V22" stroke="#0e3147" strokeWidth="5" />
        {status && <path d="M797 24L738 40L797 58Z" fill={STATUS_COLORS[status]} stroke="#0e3147" strokeWidth="2" />}

        {/* Hull, with its red painted bottom */}
        <path d={HULL} fill="#0e3147" />
        <rect x="0" y="284" width="900" height="20" fill="#b92d23" clipPath={`url(#${clipId})`} />
        <path d="M30 110H880" stroke="#fbfdfd" strokeWidth="5" />
        <text x="92" y="156" fill="#fbfdfd" fontSize="36">{hullName}</text>

        {holds.map((hold) => (
          <g key={hold.id}>
            <rect
              x={hold.x + 2} y={HOLD.top} width={hold.width - 4} height={HOLD.height} rx="3"
              fill={FILLS[hold.state]}
              stroke={hold.state === 'open' || hold.state === 'skipped' ? '#6f8e9c' : 'none'}
              strokeWidth="2" strokeDasharray={hold.state === 'open' ? '6 5' : 'none'}
            />
            {hold.state === 'flooded' && (
              <rect
                className="ship-flood"
                style={{ transform: settled ? 'scaleY(1)' : 'scaleY(0)' }}
                x={hold.x + 2} y={HOLD.top + 24} width={hold.width - 4} height={HOLD.height - 24} rx="3" fill="#3f9cb8"
              />
            )}
            {(hold.state === 'verified' || hold.state === 'done') && (
              <path
                d={`M${hold.x + hold.width / 2 - 12} 222l8 9l16 -19`}
                fill="none" stroke={hold.state === 'verified' ? '#1a7553' : '#48626f'} strokeWidth="5"
              />
            )}
            {showLabels && (
              <text
                className="ship-labels" x={hold.x + hold.width / 2} y="268"
                textAnchor="middle" fontSize="18" fill={hold.state === 'flooded' ? '#071f2e' : LABEL_FILLS[hold.state]}
              >
                {hold.label}
              </text>
            )}
          </g>
        ))}
      </g>
    </svg>
  );
}
