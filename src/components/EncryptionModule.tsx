import React, { useState } from 'react'
import { bitsToString } from '../lib/a51'

interface EncryptionModuleProps {
  keystream: number[]
  plaintext: string
  setPlaintext: (val: string) => void
}

const EncryptionModule: React.FC<EncryptionModuleProps> = ({ keystream, plaintext, setPlaintext }) => {
  return (
    <div className="encryption-module">
      <div className="cyber-panel">
        <h3>Stream Cipher XOR Module</h3>
        <p className="dimmed">This module applies the generated keystream to your message using bitwise XOR.</p>
        
        <div className="keystream-status">
          <div className="status-label">Available Keystream Buffer:</div>
          <div className="status-value">{keystream.length} bits</div>
          <div className="progress-bar-container">
            <div 
              className="progress-bar" 
              style={{ width: `${Math.min(100, (keystream.length / (plaintext.length * 8)) * 100)}%` }}
            ></div>
          </div>
        </div>

        <div className="input-section">
          <label>Message to Encrypt/Decrypt:</label>
          <textarea 
            value={plaintext} 
            onChange={(e) => setPlaintext(e.target.value)}
            className="cyber-input cyber-textarea"
            placeholder="Enter text..."
          />
        </div>

        <div className="xor-analysis">
          <h4>Bit-Level Transformation Analysis</h4>
          <div className="xor-table-container">
            <table className="xor-table">
              <thead>
                <tr>
                  <th>CHAR</th>
                  <th>DATA BITS (P)</th>
                  <th>KEYSTREAM (K)</th>
                  <th>P ⊕ K</th>
                  <th>RESULT</th>
                </tr>
              </thead>
              <tbody>
                {plaintext.split('').map((char, i) => {
                  const charBits = char.charCodeAt(0).toString(2).padStart(8, '0').split('').map(Number)
                  const offset = i * 8
                  const hasBits = offset + 8 <= keystream.length
                  const ksBits = hasBits ? keystream.slice(offset, offset + 8) : []
                  const resultBits = hasBits ? charBits.map((b, j) => b ^ ksBits[j]) : []
                  const resultChar = hasBits ? String.fromCharCode(parseInt(resultBits.join(''), 2)) : '?'
                  const resultHex = hasBits ? parseInt(resultBits.join(''), 2).toString(16).padStart(2, '0').toUpperCase() : '??'

                  return (
                    <tr key={i} className={hasBits ? 'ready' : 'pending'}>
                      <td>{char === ' ' ? '[SPACE]' : char}</td>
                      <td className="bits">{charBits.join('')}</td>
                      <td className="bits ks">{hasBits ? ksBits.join('') : '........'}</td>
                      <td className="bits result">{hasBits ? resultBits.join('') : '........'}</td>
                      <td className="out-char">
                        <div className="char-val">{resultChar}</div>
                        <div className="hex-val">0x{resultHex}</div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {keystream.length < plaintext.length * 8 && (
            <div className="warning-box">
              <span className="warning-text">Insufficient keystream bits. Go to "Keystream Generation" to generate more.</span>
            </div>
          )}
        </div>

        {keystream.length >= plaintext.length * 8 && (
          <div className="final-results">
            <h4>Final Ciphertext Result</h4>
            <div className="result-group">
              <div className="result-item">
                <label>Hexadecimal:</label>
                <div className="value">
                  {plaintext.split('').map((char, i) => {
                    const charBits = char.charCodeAt(0).toString(2).padStart(8, '0').split('').map(Number)
                    const ksBits = keystream.slice(i * 8, i * 8 + 8)
                    const res = charBits.map((b, j) => b ^ ksBits[j])
                    return parseInt(res.join(''), 2).toString(16).padStart(2, '0').toUpperCase()
                  }).join(' ')}
                </div>
              </div>
              <div className="result-item">
                <label>Base64:</label>
                <div className="value b64">
                  {(() => {
                    const bytes = plaintext.split('').map((char, i) => {
                      const charBits = char.charCodeAt(0).toString(2).padStart(8, '0').split('').map(Number)
                      const ksBits = keystream.slice(i * 8, i * 8 + 8)
                      const res = charBits.map((b, j) => b ^ ksBits[j])
                      return parseInt(res.join(''), 2)
                    })
                    return btoa(String.fromCharCode(...bytes))
                  })()}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .encryption-module {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .keystream-status {
          margin: 20px 0;
          padding: 15px;
          background: rgba(0, 0, 0, 0.3);
          border: 1px solid rgba(0, 243, 255, 0.2);
        }
        .status-label { font-size: 0.7rem; color: var(--text-dim); text-transform: uppercase; }
        .status-value { font-size: 1.5rem; color: var(--neon-blue); font-weight: bold; margin: 5px 0; }
        
        .progress-bar-container {
          height: 4px;
          background: rgba(255, 255, 255, 0.1);
          width: 100%;
          margin-top: 10px;
        }
        .progress-bar {
          height: 100%;
          background: var(--neon-blue);
          box-shadow: 0 0 10px var(--neon-blue);
          transition: width 0.3s ease;
        }

        .input-section {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin-bottom: 25px;
        }
        .input-section label {
          font-size: 0.8rem;
          color: var(--neon-green);
          text-transform: uppercase;
        }
        .cyber-textarea {
          min-height: 80px;
          resize: vertical;
        }
        
        .xor-analysis h4, .final-results h4 {
          font-size: 0.9rem;
          color: var(--neon-green);
          text-transform: uppercase;
          margin-bottom: 15px;
          border-bottom: 1px solid rgba(0, 255, 65, 0.2);
          padding-bottom: 5px;
        }

        .final-results {
          margin-top: 30px;
          padding: 20px;
          background: rgba(0, 243, 255, 0.05);
          border: 1px solid var(--neon-blue);
        }
        .result-group {
          display: flex;
          flex-direction: column;
          gap: 15px;
        }
        .result-item label {
          display: block;
          font-size: 0.7rem;
          color: var(--text-dim);
          text-transform: uppercase;
          margin-bottom: 5px;
        }
        .result-item .value {
          font-family: monospace;
          background: rgba(0, 0, 0, 0.4);
          padding: 10px;
          border: 1px solid rgba(255, 255, 255, 0.1);
          word-break: break-all;
          color: var(--neon-blue);
        }
        .value.b64 {
          color: var(--neon-green);
          font-weight: bold;
        }

        .warning-box {
          margin-top: 15px;
          padding: 10px;
          border: 1px dashed #ff0055;
          background: rgba(255, 0, 85, 0.05);
          text-align: center;
        }
        .warning-text {
          color: #ff0055;
          font-size: 0.8rem;
          font-weight: bold;
        }

        .xor-table-container {
          overflow-x: auto;
        }
        .xor-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.8rem;
          text-align: left;
        }
        .xor-table th {
          color: var(--neon-blue);
          padding: 8px;
          border-bottom: 1px solid rgba(0, 243, 255, 0.2);
        }
        .xor-table td {
          padding: 8px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.05);
        }
        .xor-table tr.pending { opacity: 0.3; }
        .xor-table tr.ready { color: var(--neon-green); }
        .bits { font-family: monospace; letter-spacing: 2px; }
        .ks { color: #ff00ff; }
        .result { color: var(--neon-blue); }
        .out-char { 
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
        }
        .char-val { font-weight: bold; font-size: 1.1rem; color: var(--neon-blue); min-height: 1.2em; }
        .hex-val { font-size: 0.6rem; color: var(--text-dim); font-family: monospace; }
      `}} />
    </div>
  )
}

export default EncryptionModule
