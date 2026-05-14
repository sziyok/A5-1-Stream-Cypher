import React from 'react'

interface A51DiagramProps {
  r1State: number[]
  r2State: number[]
  r3State: number[]
  currentStep: string
}

const A51Diagram: React.FC<A51DiagramProps> = ({ r1State, r2State, r3State, currentStep }) => {
  if (!r1State.length) return null

  const b1 = r1State[8]
  const b2 = r2State[10]
  const b3 = r3State[10]
  const majority = (b1 + b2 + b3) >= 2 ? 1 : 0

  const r1Clocking = currentStep === 'generating' || currentStep === 'warming_up' ? b1 === majority : true
  const r2Clocking = currentStep === 'generating' || currentStep === 'warming_up' ? b2 === majority : true
  const r3Clocking = currentStep === 'generating' || currentStep === 'warming_up' ? b3 === majority : true

  const CELL_SIZE = 22
  const CELL_GAP = 2

  const renderRegister = (state: number[], prefix: string, y: number, clockIdx: number, taps: number[], isClocking: boolean) => {
    return (
      <g transform={`translate(50, ${y})`} className={isClocking ? 'is-clocking' : 'is-stalled'}>
        <text x="-10" y="15" className="reg-title" style={{ fill: isClocking ? 'var(--neon-green)' : 'var(--text-dim)' }}>
          Register {prefix === 'x' ? '1' : prefix === 'y' ? '2' : '3'}
        </text>
        {state.map((bit, i) => {
          const isTap = taps.includes(i)
          const isClock = i === clockIdx
          const x = i * (CELL_SIZE + CELL_GAP)
          return (
            <g key={i} transform={`translate(${x}, 25)`}>
              <rect 
                width={CELL_SIZE} 
                height={CELL_SIZE} 
                className={`cell-box ${isClock ? 'clock-cell' : ''} ${isTap ? 'tap-cell' : ''}`}
              />
              <text x={CELL_SIZE / 2} y={CELL_SIZE / 2 + 5} className="cell-val">{bit}</text>
              <text x={CELL_SIZE / 2} y={CELL_SIZE + 12} className="cell-label">{prefix}{i}</text>
              {i < state.length - 1 && (
                <path d={`M ${CELL_SIZE} ${CELL_SIZE / 2} L ${CELL_SIZE + CELL_GAP} ${CELL_SIZE / 2}`} className="shift-arrow" />
              )}
            </g>
          )
        })}
      </g>
    )
  }

  const drawXOR = (x: number, y: number) => (
    <g transform={`translate(${x}, ${y})`}>
      <circle r="10" className="xor-gate" />
      <text y="5" className="xor-sym">⊕</text>
    </g>
  )

  return (
    <div className="a51-diagram-container">
      <svg viewBox="0 0 850 450" className="a51-svg">
        <defs>
          <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="0" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="var(--neon-blue)" />
          </marker>
        </defs>

        {/* Registers */}
        {renderRegister(r1State, 'x', 40, 8, [13, 16, 17, 18], r1Clocking)}
        {renderRegister(r2State, 'y', 140, 10, [20, 21], r2Clocking)}
        {renderRegister(r3State, 'z', 240, 10, [7, 20, 21, 22], r3Clocking)}

        {/* Feedback R1 */}
        <g className="feedback-path">
          <path d="M 342 90 L 342 110 L 10 110 L 10 65 L 45 65" className="wire" markerEnd="url(#arrowhead)" />
          {drawXOR(342, 110)}
          <line x1={13 * 24 + 61} y1={40 + 25} x2="342" y2="100" className="wire-thin" />
          <line x1={16 * 24 + 61} y1={40 + 25} x2="342" y2="100" className="wire-thin" />
          <line x1={17 * 24 + 61} y1={40 + 25} x2="342" y2="100" className="wire-thin" />
          <line x1={18 * 24 + 61} y1={40 + 25} x2="342" y2="100" className="wire-thin" />
        </g>

        {/* Feedback R2 */}
        <g className="feedback-path">
          <path d="M 540 190 L 540 210 L 10 210 L 10 165 L 45 165" className="wire" markerEnd="url(#arrowhead)" />
          {drawXOR(540, 210)}
          <line x1={20 * 24 + 61} y1={140 + 25} x2="540" y2="200" className="wire-thin" />
          <line x1={21 * 24 + 61} y1={140 + 25} x2="540" y2="200" className="wire-thin" />
        </g>

        {/* Feedback R3 */}
        <g className="feedback-path">
          <path d="M 560 290 L 560 310 L 10 310 L 10 265 L 45 265" className="wire" markerEnd="url(#arrowhead)" />
          {drawXOR(560, 310)}
          <line x1={7 * 24 + 61} y1={240 + 25} x2="560" y2="300" className="wire-thin" />
          <line x1={20 * 24 + 61} y1={240 + 25} x2="560" y2="300" className="wire-thin" />
          <line x1={21 * 24 + 61} y1={240 + 25} x2="560" y2="300" className="wire-thin" />
          <line x1={22 * 24 + 61} y1={240 + 25} x2="560" y2="300" className="wire-thin" />
        </g>

        {/* Keystream XOR */}
        <g className="output-path">
          <path d="M 490 65 L 800 65 L 800 150" className="wire-green" />
          <path d="M 565 165 L 800 165" className="wire-green" />
          <path d="M 590 265 L 800 265 L 800 180" className="wire-green" markerEnd="url(#arrowhead)" />
          {drawXOR(800, 165)}
          <text x="815" y="170" className="keystream-text">Keystream</text>
        </g>

        {/* Legend */}
        <g transform="translate(50, 380)">
          <rect width="15" height="15" className="cell-box clock-cell" />
          <text x="25" y="12" className="legend-text">Clock Bit</text>
          
          <rect x="120" width="15" height="15" className="cell-box tap-cell" />
          <text x="145" y="12" className="legend-text">Tap Bit</text>
          
          <text x="250" y="12" className="legend-text" style={{fill: 'var(--neon-green)'}}>Blue Label = Register Stepped</text>
        </g>
      </svg>

      <style dangerouslySetInnerHTML={{ __html: `
        .a51-diagram-container {
          background: #111;
          padding: 20px;
          border: 1px solid #333;
          border-radius: 4px;
          margin-top: 20px;
        }
        .a51-svg { width: 100%; height: auto; }
        .reg-title { font-size: 14px; font-weight: bold; }
        .cell-box { fill: #222; stroke: #444; stroke-width: 1; }
        .clock-cell { fill: rgba(255, 0, 0, 0.2); stroke: #ff4444; }
        .tap-cell { fill: rgba(255, 165, 0, 0.2); stroke: #ffa500; }
        .cell-val { fill: #eee; font-size: 10px; text-anchor: middle; font-family: monospace; }
        .cell-label { fill: #666; font-size: 8px; text-anchor: middle; }
        .shift-arrow { stroke: #333; stroke-width: 1; fill: none; }
        .xor-gate { fill: #222; stroke: #eee; stroke-width: 1.5; }
        .xor-sym { fill: #eee; font-size: 12px; text-anchor: middle; font-weight: bold; }
        .wire { fill: none; stroke: var(--neon-blue); stroke-width: 1.5; opacity: 0.6; }
        .wire-thin { fill: none; stroke: var(--neon-blue); stroke-width: 1; opacity: 0.3; }
        .wire-green { fill: none; stroke: var(--neon-green); stroke-width: 1.5; opacity: 0.6; }
        .keystream-text { fill: var(--neon-green); font-size: 14px; font-weight: bold; }
        .legend-text { fill: #aaa; font-size: 12px; }
        .is-stalled { opacity: 0.4; filter: grayscale(1); }
        .is-clocking { opacity: 1; }
      `}} />
    </div>
  )
}

export default A51Diagram
