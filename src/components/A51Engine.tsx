import React, { useState, useEffect, useRef, useMemo } from 'react'
import { stringToBits, A51 } from '../lib/a51'
import LFSRDisplay from './LFSRDisplay'
import A51Diagram from './A51Diagram'
import { Play, Pause, SkipForward, SkipBack, RotateCcw, Zap, Binary, Info, Layout } from 'lucide-react'

interface A51EngineProps {
  r1State: number[]
  r2State: number[]
  r3State: number[]
  r1Info: any
  r2Info: any
  r3Info: any
  keystream: number[]
  currentStep: string
  iteration: number
  activeBit: number | null
  lastAction: string
  canGoBack: boolean
  startInitialization: (key: string, frame: string) => void
  fastInitialize: (key: string, frame: string) => void
  nextStep: () => void
  prevStep: () => void
  keyInput: string
  setKeyInput: (val: string) => void
  frameInput: string
  setFrameInput: (val: string) => void
}

const A51Engine: React.FC<A51EngineProps> = ({ 
  r1State, 
  r2State, 
  r3State, 
  r1Info,
  r2Info,
  r3Info,
  keystream, 
  currentStep, 
  iteration, 
  activeBit,
  lastAction,
  canGoBack,
  startInitialization, 
  fastInitialize,
  nextStep,
  prevStep,
  keyInput,
  setKeyInput,
  frameInput,
  setFrameInput
}) => {
  const [isAutoPlaying, setIsAutoPlaying] = useState(false)
  const [autoSpeed, setAutoSpeed] = useState(100)
  const [showBinaryInputs, setShowBinaryInputs] = useState(false)
  const [viewMode, setViewMode] = useState<'grid' | 'diagram'>('grid')
  
  const keyBits = useMemo(() => stringToBits(keyInput).slice(0, 64), [keyInput])
  const frameBits = useMemo(() => stringToBits(frameInput).slice(0, 22), [frameInput])

  const autoPlayRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (isAutoPlaying && currentStep !== 'idle') {
      autoPlayRef.current = setInterval(() => {
        nextStep()
      }, autoSpeed)
    } else {
      if (autoPlayRef.current) clearInterval(autoPlayRef.current)
    }
    return () => {
      if (autoPlayRef.current) clearInterval(autoPlayRef.current)
    }
  }, [isAutoPlaying, currentStep, nextStep, autoSpeed])

  const handleStartStepByStep = () => {
    setIsAutoPlaying(false)
    startInitialization(keyInput, frameInput)
  }

  const handleFastStart = () => {
    setIsAutoPlaying(false)
    fastInitialize(keyInput, frameInput)
  }

  const majority = () => {
    if (!r1State.length) return null
    const b1 = r1State[8]
    const b2 = r2State[10]
    const b3 = r3State[10]
    return (b1 + b2 + b3) >= 2 ? 1 : 0
  }

  const mBit = majority()

  const getStepDescription = () => {
    if (currentStep === 'idle') return <p>Protocol ready. Initialize with a 64-bit key and 22-bit frame number.</p>

    return (
      <div className="phase-info">
        <div className="phase-header-row">
          <div className="phase-title">
            {currentStep === 'mixing_key' && <><Binary size={16} /> PHASE 1: KEY MIXING</>}
            {currentStep === 'mixing_frame' && <><Binary size={16} /> PHASE 2: FRAME MIXING</>}
            {currentStep === 'warming_up' && <><Zap size={16} /> PHASE 3: WARM-UP</>}
            {currentStep === 'generating' && <><Play size={16} /> PHASE 4: GENERATION</>}
          </div>
          <div className="iteration-count">
            {currentStep === 'mixing_key' && `${iteration}/64`}
            {currentStep === 'mixing_frame' && `${iteration}/22`}
            {currentStep === 'warming_up' && `${iteration}/100`}
            {currentStep === 'generating' && `${iteration} bits generated`}
          </div>
        </div>
        
        <div className="last-action-box">
          <div className="action-label">LAST ACTION:</div>
          <div className="action-text">{lastAction}</div>
        </div>

        <div className="upcoming-explanation">
          <Info size={14} />
          {currentStep === 'mixing_key' && "Next: Clock all registers and XOR the next key bit into them."}
          {currentStep === 'mixing_frame' && "Next: Clock all registers and XOR the next frame bit into them."}
          {currentStep === 'warming_up' && "Next: Step using Majority Clocking Rule (no output produced)."}
          {currentStep === 'generating' && "Next: Step using Majority Rule and XOR register outputs for next keystream bit."}
        </div>
      </div>
    )
  }

  const isMixing = currentStep === 'mixing_key' || currentStep === 'mixing_frame'

  return (
    <div className="a51-engine">
      <div className="control-panel">
        <div className="input-row">
          <label>64-bit Key:</label>
          <input 
            type="text" 
            maxLength={16} 
            value={keyInput} 
            onChange={(e) => setKeyInput(e.target.value)} 
            className="cyber-input"
          />
        </div>
        <div className="input-row">
          <label>22-bit Frame:</label>
          <input 
            type="text" 
            maxLength={8} 
            value={frameInput} 
            onChange={(e) => setFrameInput(e.target.value)} 
            className="cyber-input"
          />
        </div>

        <button 
          className="cyber-btn text-only" 
          onClick={() => setShowBinaryInputs(!showBinaryInputs)}
          style={{ alignSelf: 'flex-start', border: 'none', padding: '0', height: 'auto', background: 'transparent' }}
        >
          <Binary size={12} /> {showBinaryInputs || isMixing ? 'Hide' : 'Show'} Bit Representation
        </button>

        {(showBinaryInputs || isMixing) && (
          <div className="binary-preview">
            <div className={`bits-strip ${currentStep === 'mixing_key' ? 'active-strip' : ''}`}>
              <span className="label">Key Bits (64):</span>
              <div className="bits">
                {keyBits.map((b, i) => (
                  <span key={i} className={`bit ${b ? 'one' : 'zero'} ${currentStep === 'mixing_key' && iteration === i ? 'current-mixing' : ''}`}>
                    {b}
                  </span>
                ))}
              </div>
            </div>
            <div className={`bits-strip ${currentStep === 'mixing_frame' ? 'active-strip' : ''}`}>
              <span className="label">Frame Bits (22):</span>
              <div className="bits">
                {frameBits.map((b, i) => (
                  <span key={i} className={`bit ${b ? 'one' : 'zero'} ${currentStep === 'mixing_frame' && iteration === i ? 'current-mixing' : ''}`}>
                    {b}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="action-row">
          <button className="cyber-btn" onClick={handleStartStepByStep}>
            <RotateCcw size={14} /> Reset
          </button>
          <button className="cyber-btn primary" onClick={handleFastStart}>
            <Zap size={14} /> Fast Init
          </button>
          
          <div className="spacer"></div>
          
          <button 
            className="cyber-btn" 
            disabled={!canGoBack || isAutoPlaying} 
            onClick={prevStep}
          >
            <SkipBack size={14} /> Back
          </button>

          <button 
            className="cyber-btn" 
            disabled={currentStep === 'idle'} 
            onClick={() => setIsAutoPlaying(!isAutoPlaying)}
          >
            {isAutoPlaying ? <Pause size={14} /> : <Play size={14} />}
            {isAutoPlaying ? 'Pause' : 'Auto'}
          </button>
          <button 
            className="cyber-btn" 
            disabled={currentStep === 'idle' || isAutoPlaying} 
            onClick={nextStep}
          >
            Next <SkipForward size={14} />
          </button>
        </div>
        
        {isAutoPlaying && (
          <div className="speed-control">
            <label>Auto-Step Interval: <span>{autoSpeed}ms</span></label>
            <input 
              type="range" 
              min="20" 
              max="1000" 
              step="20" 
              value={autoSpeed} 
              onChange={(e) => setAutoSpeed(Number(e.target.value))} 
            />
          </div>
        )}
      </div>

      <div className="visualization-area">
        <div className="view-toggle">
          <button 
            className={`cyber-btn small ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
          >
            <Layout size={12} /> Grid View
          </button>
          <button 
            className={`cyber-btn small ${viewMode === 'diagram' ? 'active' : ''}`}
            onClick={() => setViewMode('diagram')}
          >
            <Binary size={12} /> Logical Diagram
          </button>
        </div>

        <div className="status-badge">
          STATE: {currentStep.toUpperCase()}
        </div>
        
        <div className="phase-description">
          {getStepDescription()}
        </div>

        {viewMode === 'diagram' ? (
          <A51Diagram 
            r1State={r1State} 
            r2State={r2State} 
            r3State={r3State} 
            currentStep={currentStep} 
          />
        ) : (
          <>
            <div className="lfsrs">
              <LFSRDisplay 
                state={r1State} 
                label="R1 (19 bits)" 
                clockBit={8} 
                taps={[13,16,17,18]} 
                isInjecting={isMixing} 
                injectedBit={activeBit}
                info={r1Info}
              />
              <LFSRDisplay 
                state={r2State} 
                label="R2 (22 bits)" 
                clockBit={10} 
                taps={[20,21]} 
                isInjecting={isMixing} 
                injectedBit={activeBit}
                info={r2Info}
              />
              <LFSRDisplay 
                state={r3State} 
                label="R3 (23 bits)" 
                clockBit={10} 
                taps={[7,20,21,22]} 
                isInjecting={isMixing} 
                injectedBit={activeBit}
                info={r3Info}
              />
            </div>
            <div className="viz-legend">
              <div className="legend-item">
                <span className="legend-marker clock">C</span>
                <span>Clock Bit (Majority Rule)</span>
              </div>
              <div className="legend-item">
                <span className="legend-marker tap">T</span>
                <span>Feedback Tap (XORed for feedback)</span>
              </div>
            </div>
          </>
        )}

        {currentStep === 'generating' && (
          <div className="majority-box">
            <div className="majority-label">MAJORITY CLOCKING RULE</div>
            <div className="majority-bits">
              <div className={`m-bit-info ${r1State[8] === mBit ? 'active' : ''}`}>
                <span className="label">R1[8]</span>
                <span className="val">{r1State[8]}</span>
              </div>
              <div className={`m-bit-info ${r2State[10] === mBit ? 'active' : ''}`}>
                <span className="label">R2[10]</span>
                <span className="val">{r2State[10]}</span>
              </div>
              <div className={`m-bit-info ${r3State[10] === mBit ? 'active' : ''}`}>
                <span className="label">R3[10]</span>
                <span className="val">{r3State[10]}</span>
              </div>
            </div>
            <div className="majority-result">
              Majority = <span className="highlight">{mBit}</span>
            </div>
            <p className="dimmed">Highlighted registers will clock.</p>
          </div>
        )}

        <div className="keystream-view">
          <div className="section-header">
            <h4>Generated Keystream</h4>
            <span className="count">{keystream.length} bits</span>
          </div>
          <div className="keystream-bits">
            {keystream.map((b, i) => (
              <span key={i} className={`bit ${b ? 'one' : 'zero'}`}>{b}</span>
            ))}
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .a51-engine {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .control-panel {
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: 20px;
          border: 1px solid rgba(0, 243, 255, 0.2);
          background: rgba(0, 0, 0, 0.2);
        }
        .binary-preview {
          padding: 10px;
          background: rgba(0, 0, 0, 0.3);
          border: 1px solid rgba(0, 243, 255, 0.1);
          font-size: 0.65rem;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .bits-strip {
          display: flex;
          flex-direction: column;
          gap: 4px;
          opacity: 0.4;
          transition: all 0.3s ease;
        }
        .bits-strip.active-strip {
          opacity: 1;
        }
        .bits-strip .label { color: var(--text-dim); }
        .bits-strip .bits {
          display: flex;
          flex-wrap: wrap;
          gap: 2px;
        }
        .bits-strip .bit { transition: all 0.2s; }
        .bits-strip .bit.one { color: var(--neon-blue); }
        .bits-strip .bit.zero { color: rgba(255, 255, 255, 0.1); }
        .bits-strip .bit.current-mixing {
          color: var(--neon-green);
          font-weight: bold;
          transform: scale(1.5);
          text-shadow: 0 0 10px var(--neon-green);
        }

        .input-row {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .input-row label {
          width: 120px;
          font-size: 0.75rem;
          color: var(--neon-blue);
          text-transform: uppercase;
        }
        .action-row {
          display: flex;
          gap: 10px;
          margin-top: 10px;
          align-items: center;
        }
        .spacer { flex-grow: 1; }
        .cyber-btn {
          font-size: 0.7rem;
          padding: 6px 12px;
        }
        .cyber-btn.small {
          padding: 4px 8px;
          font-size: 0.65rem;
        }
        .cyber-btn.active {
          background: rgba(0, 243, 255, 0.2);
          border-color: var(--neon-green);
          color: var(--neon-green);
        }
        .speed-control {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-top: 15px;
          padding: 10px;
          background: rgba(0, 243, 255, 0.05);
          border: 1px solid rgba(0, 243, 255, 0.1);
        }
        .speed-control label {
          font-size: 0.65rem;
          color: var(--text-dim);
          text-transform: uppercase;
          display: flex;
          justify-content: space-between;
        }
        .speed-control label span {
          color: var(--neon-blue);
          font-weight: bold;
        }
        .speed-control input {
          width: 100%;
          accent-color: var(--neon-blue);
          cursor: pointer;
        }
        .visualization-area {
          border: 1px solid var(--neon-green);
          padding: 25px 20px 20px;
          position: relative;
          background: rgba(0, 255, 65, 0.02);
        }
        .view-toggle {
          position: absolute;
          top: 10px;
          right: 20px;
          display: flex;
          gap: 10px;
          z-index: 10;
        }
        .status-badge {
          position: absolute;
          top: -10px;
          left: 20px;
          background: var(--dark-bg);
          border: 1px solid var(--neon-green);
          padding: 2px 12px;
          font-size: 0.7rem;
          color: var(--neon-green);
          font-weight: bold;
        }
        .phase-description {
          font-size: 0.85rem;
          color: var(--text-dim);
          margin-bottom: 20px;
          padding: 15px;
          background: rgba(255, 255, 255, 0.02);
          border-left: 3px solid var(--neon-green);
          margin-right: 200px; /* Make space for view toggle */
        }
        .phase-info {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .phase-header-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .phase-title {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--neon-green);
          font-weight: bold;
          text-transform: uppercase;
          font-size: 0.9rem;
          letter-spacing: 1px;
        }
        .iteration-count {
          font-size: 0.8rem;
          color: var(--neon-blue);
          font-family: var(--font-mono);
        }
        .last-action-box {
          background: rgba(0, 243, 255, 0.05);
          padding: 10px;
          border: 1px solid rgba(0, 243, 255, 0.2);
        }
        .action-label {
          font-size: 0.6rem;
          color: var(--neon-blue);
          margin-bottom: 4px;
          font-weight: bold;
        }
        .action-text {
          font-size: 0.85rem;
          color: #fff;
          font-style: italic;
        }
        .upcoming-explanation {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.75rem;
          color: var(--text-dim);
          border-top: 1px solid rgba(255, 255, 255, 0.05);
          padding-top: 8px;
        }
        .lfsrs {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .viz-legend {
          display: flex;
          gap: 20px;
          margin-top: 10px;
          padding: 10px;
          background: rgba(0, 0, 0, 0.2);
          border: 1px solid rgba(255, 255, 255, 0.05);
        }
        .legend-item {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.65rem;
          color: var(--text-dim);
        }
        .legend-marker {
          width: 16px;
          height: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          font-size: 0.5rem;
          border: 1px solid;
        }
        .legend-marker.clock {
          border-color: var(--neon-blue);
          color: var(--neon-blue);
          background: rgba(0, 243, 255, 0.1);
        }
        .legend-marker.tap {
          border-color: #ff00ff;
          color: #ff00ff;
          border-bottom-width: 2px;
        }
      `}} />
    </div>
  )
}

export default A51Engine
