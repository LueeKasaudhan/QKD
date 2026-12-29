import { BB84Qubit, polarizationSymbol } from '../algorithms/bb84';

interface BB84OpticalBenchProps {
  qubit: BB84Qubit;
  stage: 'alice' | 'to_eve' | 'at_eve' | 'to_bob' | 'at_bob' | 'batch';
  evePresent: boolean;
  revealSecrets: boolean;
}

function PhotonArrow({
  x,
  y,
  angle,
  color,
  size = 18,
}: {
  x: number;
  y: number;
  angle: number;
  color: string;
  size?: number;
}) {
  return (
    <g transform={`translate(${x}, ${y}) rotate(${angle})`}>
      <line
        x1={0}
        y1={size}
        x2={0}
        y2={-size}
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <polygon points={`0,${-size - 6} -5,${-size + 3} 5,${-size + 3}`} fill={color} />
      <polygon points={`0,${size + 6} -4,${size - 2} 4,${size - 2}`} fill={color} opacity="0.4" />
    </g>
  );
}

export function BB84OpticalBench({
  qubit,
  stage,
  evePresent,
  revealSecrets,
}: BB84OpticalBenchProps) {
  const showEveNode = evePresent || qubit.eveIntercepted;

  const activePhotonAngle =
    stage === 'at_bob'
      ? qubit.bobAngle
      : (stage === 'at_eve' || stage === 'to_bob') && qubit.eveIntercepted && qubit.eveAngle !== null
        ? qubit.eveAngle
        : qubit.channelNoiseFlip && stage !== 'alice'
          ? (qubit.aliceAngle + 90) % 180
          : qubit.aliceAngle;

  const photonColor =
    stage === 'at_bob' && qubit.basisMatch && qubit.isError
      ? '#BE123C'
      : qubit.eveDisturbed && (stage === 'at_eve' || stage === 'to_bob')
        ? '#B45309'
        : '#0369A1';

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 overflow-x-auto subtle-scroll">
        <svg
          viewBox="0 0 860 210"
          className="w-full min-w-[740px] h-auto block"
          role="img"
          aria-label={`Optical fiber transmission diagram for photon q${qubit.index}`}
        >
          {/* Fiber track */}
          <line
            x1="166"
            y1="96"
            x2="694"
            y2="96"
            stroke="#CBD5E1"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <line
            x1="166"
            y1="96"
            x2="694"
            y2="96"
            stroke="#E2E8F0"
            strokeWidth="2"
            strokeDasharray="6 6"
          />

          {/* Channel labels cleanly below stations, centered inside each open fiber gap */}
          <text
            x="261"
            y="190"
            textAnchor="middle"
            className="text-xs font-mono"
            fill="#64748B"
          >
            QUANTUM FIBER
          </text>
          <text
            x="599"
            y="190"
            textAnchor="middle"
            className="text-xs font-mono"
            fill={qubit.channelNoiseFlip ? '#B45309' : '#64748B'}
          >
            {qubit.channelNoiseFlip ? 'NOISE FLIP DETECTED' : 'POLARIZED PHOTON'}
          </text>

          {/* Alice station (x: 16..166) */}
          <g transform="translate(16, 32)">
            <rect
              x="0"
              y="0"
              width="150"
              height="130"
              rx="12"
              fill="#FFFFFF"
              stroke={stage === 'alice' ? '#0284C7' : '#0F172A'}
              strokeWidth={stage === 'alice' ? '2' : '1.5'}
            />
            <text x="75" y="22" textAnchor="middle" className="text-xs font-semibold" fill="#0F172A">
              Alice (Sender)
            </text>
            <circle cx="75" cy="65" r="28" fill="#F0F9FF" stroke="#0284C7" strokeWidth="1.5" />
            <PhotonArrow x={75} y={65} angle={qubit.aliceAngle} color="#0369A1" size={14} />
            <text x="75" y="114" textAnchor="middle" className="text-xs font-mono" fill="#334155">
              {revealSecrets
                ? `bit ${qubit.aliceBit} · ${qubit.aliceBasis} (${qubit.aliceAngle}°)`
                : `basis ${qubit.aliceBasis}`}
            </text>
          </g>

          {/* Eve intercept-resend station (x: 356..504) */}
          {showEveNode ? (
            <g transform="translate(356, 26)">
              <rect
                x="0"
                y="0"
                width="148"
                height="140"
                rx="12"
                fill={qubit.eveDisturbed ? '#FFFBEB' : '#FFFFFF'}
                stroke={
                  qubit.eveIntercepted
                    ? qubit.eveDisturbed
                      ? '#D97706'
                      : '#475569'
                    : '#CBD5E1'
                }
                strokeWidth={stage === 'at_eve' ? '2.2' : '1.5'}
                strokeDasharray={qubit.eveIntercepted ? undefined : '5 4'}
              />
              <text
                x="74"
                y="21"
                textAnchor="middle"
                className="text-xs font-semibold"
                fill={qubit.eveDisturbed ? '#92400E' : '#334155'}
              >
                Eve (Spy)
              </text>
              <circle
                cx="74"
                cy="66"
                r="26"
                fill={qubit.eveIntercepted ? '#FEF3C7' : '#F8FAFC'}
                stroke={qubit.eveIntercepted ? '#D97706' : '#CBD5E1'}
                strokeWidth="1.4"
              />
              {qubit.eveIntercepted && qubit.eveAngle !== null ? (
                <PhotonArrow
                  x={74}
                  y={66}
                  angle={qubit.eveAngle}
                  color={qubit.eveDisturbed ? '#B45309' : '#475569'}
                  size={13}
                />
              ) : (
                <text x="74" y="70" textAnchor="middle" className="text-xs font-mono" fill="#94A3B8">
                  SKIP
                </text>
              )}
              <text
                x="74"
                y="112"
                textAnchor="middle"
                className="text-xs font-mono"
                fill={qubit.eveDisturbed ? '#92400E' : '#475569'}
              >
                {qubit.eveIntercepted
                  ? `basis ${qubit.eveBasis} · read ${revealSecrets ? qubit.eveBit : '?'}`
                  : 'not tapped'}
              </text>
              {qubit.eveDisturbed && (
                <text
                  x="74"
                  y="129"
                  textAnchor="middle"
                  className="text-xs font-mono font-semibold"
                  fill="#B45309"
                >
                  STATE DISTURBED
                </text>
              )}
            </g>
          ) : (
            <g transform="translate(356, 64)">
              <rect
                x="0"
                y="0"
                width="148"
                height="64"
                rx="10"
                fill="#FFFFFF"
                stroke="#E2E8F0"
                strokeWidth="1.2"
              />
              <text x="74" y="28" textAnchor="middle" className="text-xs font-medium" fill="#475569">
                No Eavesdropper
              </text>
              <text x="74" y="47" textAnchor="middle" className="text-xs font-mono" fill="#94A3B8">
                {qubit.channelNoiseFlip ? 'fiber noise flip' : 'clean channel'}
              </text>
            </g>
          )}

          {/* Bob station (x: 694..844) */}
          <g transform="translate(694, 32)">
            <rect
              x="0"
              y="0"
              width="150"
              height="130"
              rx="12"
              fill={stage === 'at_bob' && qubit.basisMatch && qubit.isError ? '#FFF1F2' : '#FFFFFF'}
              stroke={
                stage === 'at_bob' && qubit.basisMatch
                  ? qubit.isError
                    ? '#BE123C'
                    : '#059669'
                  : stage === 'at_bob'
                    ? '#0284C7'
                    : '#0F172A'
              }
              strokeWidth={stage === 'at_bob' ? '2' : '1.5'}
            />
            <text x="75" y="22" textAnchor="middle" className="text-xs font-semibold" fill="#0F172A">
              Bob (Receiver)
            </text>
            <circle
              cx="75"
              cy="65"
              r="28"
              fill={
                stage === 'at_bob' && qubit.basisMatch
                  ? qubit.isError
                    ? '#FFE4E6'
                    : '#ECFDF5'
                  : '#F8FAFC'
              }
              stroke={
                stage === 'at_bob' && qubit.basisMatch
                  ? qubit.isError
                    ? '#BE123C'
                    : '#059669'
                  : '#64748B'
              }
              strokeWidth="1.5"
            />
            <PhotonArrow
              x={75}
              y={65}
              angle={qubit.bobAngle}
              color={
                stage === 'at_bob' && qubit.basisMatch
                  ? qubit.isError
                    ? '#BE123C'
                    : '#047857'
                  : '#334155'
              }
              size={14}
            />
            <text x="75" y="114" textAnchor="middle" className="text-xs font-mono" fill="#334155">
              {revealSecrets
                ? `bit ${qubit.bobBit} · ${qubit.bobBasis} (${qubit.bobAngle}°)`
                : `basis ${qubit.bobBasis}`}
            </text>
          </g>

          {/* Moving photon indicator packet — always centered inside clear fiber gaps */}
          {stage !== 'batch' && (
            <g
              style={{
                transform: `translate(${
                  stage === 'alice'
                    ? 214
                    : stage === 'to_eve'
                      ? 261
                      : stage === 'at_eve'
                        ? 308
                        : stage === 'to_bob'
                          ? 599
                          : 646
                }px, 96px)`,
                transition: 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              <circle r="19" fill="#FFFFFF" stroke={photonColor} strokeWidth="2.5" />
              <PhotonArrow x={0} y={0} angle={activePhotonAngle} color={photonColor} size={10} />
              <text
                y="-26"
                textAnchor="middle"
                className="text-xs font-mono font-semibold"
                fill={photonColor}
              >
                q{qubit.index}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Polarization Encoding Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 px-1">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono">
          <span>
            Basis <strong className="text-slate-900">+</strong>: 0 ={' '}
            {polarizationSymbol(0, '+')} (0°), 1 = {polarizationSymbol(1, '+')} (90°)
          </span>
          <span aria-hidden="true" className="text-slate-300">|</span>
          <span>
            Basis <strong className="text-slate-900">×</strong>: 0 ={' '}
            {polarizationSymbol(0, '×')} (45°), 1 = {polarizationSymbol(1, '×')} (135°)
          </span>
        </div>
        <span className="font-mono text-xs text-slate-500">
          Inspecting q{qubit.index}
        </span>
      </div>
    </div>
  );
}
