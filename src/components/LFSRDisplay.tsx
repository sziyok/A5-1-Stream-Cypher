import React from 'react'
import { LFSRStepInfo } from '../lib/a51'

interface LFSRDisplayProps {
  state: number[]
  label: string
  clockBit: number
  taps: number[]
  isInjecting?: boolean
  injectedBit?: number | null
  info?: LFSRStepInfo | null
}

const LFSRDisplay: React.FC<LFSRDisplayProps> = ({ state, label, clockBit, taps, isInjecting, injectedBit, info }) => {
  const getStepExplanation = () => {
    if (!info) return null;
    if (!info.clocked) return <span className="skip-text">Paused: logic skip</span>;
    
    const tapValues = info.tapValues.join(' ⊕ ');
    
    if (info.injectedBit !== null && info.injectedBit !== undefined) {
      return (
        <div className="explanation-bubble">
          <div className="math">({tapValues}) ⊕ <span className="inj-val">{info.injectedBit}</span> = <span className="res-val">{info.feedbackResult}</span></div>
          <div className="desc">Result → Index 0</div>
        </div>
      );
    }
    
    return (
      <div className="explanation-bubble">
        <div className="math">{tapValues} = <span className="res-val">{info.feedbackResult}</span></div>
        <div className="desc">Result → Index 0</div>
      </div>
    );
  };

  return (
    <div className={`lfsr-container ${isInjecting ? 'injecting' : ''}`}>
      <div className="lfsr-header">
        <div className="lfsr-label">{label}</div>
        <div className="lfsr-explanation">{getStepExplanation()}</div>
      </div>
      <div className="lfsr-row">
        {isInjecting && (
          <div className="injection-bit animate-in">
            {injectedBit}
            <div className="injection-path"></div>
          </div>
        )}
        <div className="lfsr-grid">
          {state.map((bit, i) => (
            <div 
              key={i} 
              className={`lfsr-cell ${i === clockBit ? 'clock' : ''} ${taps.includes(i) ? 'tap' : ''} ${bit ? 'one' : 'zero'}`}
            >
              {bit}
              {i === clockBit && <div className="cell-indicator">C</div>}
              {taps.includes(i) && <div className="cell-indicator tap-indicator">T</div>}
            </div>
          ))}
        </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: `
        .lfsr-header {
          display: flex;
          align-items: center;
          gap: 15px;
          margin-bottom: 5px;
        }
        .lfsr-explanation {
          flex-grow: 1;
        }
        .skip-text {
          font-size: 0.6rem;
          color: #ff4444;
          text-transform: uppercase;
          opacity: 0.7;
        }
        .explanation-bubble {
          display: flex;
          align-items: center;
          gap: 10px;
          background: rgba(0, 243, 255, 0.05);
          border-left: 2px solid var(--neon-blue);
          padding: 2px 10px;
        }
        .math {
          font-size: 0.65rem;
          color: var(--neon-blue);
          font-family: var(--font-mono);
        }
        .desc {
          font-size: 0.55rem;
          color: var(--text-dim);
          text-transform: uppercase;
        }
        .res-val { color: var(--neon-green); font-weight: bold; }
        .inj-val { color: #ff00ff; font-weight: bold; }

        .lfsr-row {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .injection-bit {
          width: 25px;
          height: 25px;
          border: 2px solid var(--neon-blue);
          color: var(--neon-blue);
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          font-size: 0.8rem;
          position: relative;
          background: rgba(0, 243, 255, 0.1);
        }
        .injection-path {
          position: absolute;
          right: -10px;
          top: 50%;
          width: 10px;
          height: 2px;
          background: var(--neon-blue);
        }
        .animate-in {
          animation: pulse-blue 0.5s infinite alternate;
        }
        @keyframes pulse-blue {
          from { box-shadow: 0 0 5px var(--neon-blue); }
          to { box-shadow: 0 0 15px var(--neon-blue); }
        }
        .lfsr-container.injecting .lfsr-grid {
          border-color: var(--neon-blue);
        }
`}} />      <style dangerouslySetInnerHTML={{ __html: `
        .lfsr-container {
          margin: 15px 0;
          text-align: left;
        }
        .lfsr-label {
          font-size: 0.7rem;
          color: var(--neon-blue);
          text-transform: uppercase;
          font-weight: bold;
          letter-spacing: 1px;
        }
        .lfsr-grid {
          display: flex;
          gap: 2px;
          padding: 5px;
          border: 1px solid rgba(0, 243, 255, 0.2);
          background: rgba(0, 0, 0, 0.2);
          overflow-x: auto;
        }
        .lfsr-cell {
          min-width: 22px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(255, 255, 255, 0.05);
          font-size: 0.75rem;
          position: relative;
          transition: all 0.1s ease;
        }
        .lfsr-cell.one {
          color: var(--neon-green);
          background: rgba(0, 255, 65, 0.05);
          border-color: rgba(0, 255, 65, 0.2);
        }
        .lfsr-cell.zero {
          color: var(--text-dim);
        }
        .lfsr-cell.clock {
          border: 1px solid var(--neon-blue);
          background: rgba(0, 243, 255, 0.1);
          box-shadow: inset 0 0 5px rgba(0, 243, 255, 0.2);
        }
        .lfsr-cell.tap {
          border-bottom: 2px solid #ff00ff;
        }
        .cell-indicator {
          position: absolute;
          top: -14px;
          font-size: 0.5rem;
          color: var(--neon-blue);
          font-weight: bold;
        }
        .tap-indicator {
          top: auto;
          bottom: -14px;
          color: #ff00ff;
        }
      `}} />
    </div>
  )
}

export default LFSRDisplay
