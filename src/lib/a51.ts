/**
 * A5/1 Stream Cipher Educational Implementation
 *
 * Standard GSM Stream Cipher logic.
 * Registers:
 * R1: 19 bits (0-18), clock bit 8, taps 13, 16, 17, 18
 * R2: 22 bits (0-21), clock bit 10, taps 20, 21
 * R3: 23 bits (0-22), clock bit 10, taps 7, 20, 21, 22
 *
 * FIX: Key and frame loading use inject() only — no pre-clock step before
 * injection. The previous widget erroneously clocked each register before
 * injecting each key/frame bit, causing 86 extra shifts and a completely
 * different register state (and thus a different keystream/ciphertext).
 */

export interface LFSRStepInfo {
  clocked: boolean;
  tapsUsed: number[];
  tapValues: number[];
  feedbackResult: number;
  injectedBit?: number | null;
}

export class LFSR {
  size: number;
  taps: number[];
  clockBit: number;
  state: number[]; // index 0 = newest bit, index size-1 = output bit
  lastStepInfo: LFSRStepInfo;

  constructor(size: number, taps: number[], clockBit: number) {
    this.size = size;
    this.taps = taps;
    this.clockBit = clockBit;
    this.state = new Array(size).fill(0);
    this.lastStepInfo = {
      clocked: false,
      tapsUsed: taps,
      tapValues: [],
      feedbackResult: 0,
    };
  }

  getClockBitValue(): number {
    return this.state[this.clockBit];
  }

  /**
   * Normal majority-clocked step (no injection).
   * Computes feedback from taps, shifts right, places feedback at state[0].
   * Returns the output bit (state[size-1] before shift).
   */
  step(): number {
    const tapValues = this.taps.map((t) => this.state[t]);
    const feedback = tapValues.reduce((acc, val) => acc ^ val, 0);
    const output = this.state[this.size - 1];

    this.lastStepInfo = {
      clocked: true,
      tapsUsed: [...this.taps],
      tapValues,
      feedbackResult: feedback,
      injectedBit: null,
    };

    // Shift right
    for (let i = this.size - 1; i > 0; i--) {
      this.state[i] = this.state[i - 1];
    }
    this.state[0] = feedback;

    return output;
  }

  /**
   * Injection step used during key and frame loading.
   * No pre-clock: feedback = XOR(taps) ^ injectedBit, then shift.
   * This matches the standard A5/1 initialization protocol.
   */
  inject(bit: number): void {
    const tapValues = this.taps.map((t) => this.state[t]);
    const feedback = tapValues.reduce((acc, val) => acc ^ val, 0) ^ bit;

    this.lastStepInfo = {
      clocked: true,
      tapsUsed: [...this.taps],
      tapValues,
      feedbackResult: feedback,
      injectedBit: bit,
    };

    for (let i = this.size - 1; i > 0; i--) {
      this.state[i] = this.state[i - 1];
    }
    this.state[0] = feedback;
  }

  setNoStep(): void {
    this.lastStepInfo = {
      ...this.lastStepInfo,
      clocked: false,
    };
  }
}

export class A51 {
  r1: LFSR;
  r2: LFSR;
  r3: LFSR;

  constructor() {
    this.r1 = new LFSR(19, [13, 16, 17, 18], 8);
    this.r2 = new LFSR(22, [20, 21], 10);
    this.r3 = new LFSR(23, [7, 20, 21, 22], 10);
  }

  getMajorityBit(): number {
    const b1 = this.r1.getClockBitValue();
    const b2 = this.r2.getClockBitValue();
    const b3 = this.r3.getClockBitValue();
    return b1 + b2 + b3 >= 2 ? 1 : 0;
  }

  /**
   * One majority-clocked cycle. Each register steps only if its clock bit
   * matches the majority bit of all three clock bits.
   */
  step(): void {
    const majority = this.getMajorityBit();

    if (this.r1.getClockBitValue() === majority) {
      this.r1.step();
    } else {
      this.r1.setNoStep();
    }

    if (this.r2.getClockBitValue() === majority) {
      this.r2.step();
    } else {
      this.r2.setNoStep();
    }

    if (this.r3.getClockBitValue() === majority) {
      this.r3.step();
    } else {
      this.r3.setNoStep();
    }
  }

  /**
   * Advances one majority-clocked cycle and returns the output keystream bit.
   * Output = MSB of R1 XOR MSB of R2 XOR MSB of R3.
   */
  generateBit(): number {
    this.step();
    return this.r1.state[18] ^ this.r2.state[21] ^ this.r3.state[22];
  }

  reset(): void {
    this.r1 = new LFSR(19, [13, 16, 17, 18], 8);
    this.r2 = new LFSR(22, [20, 21], 10);
    this.r3 = new LFSR(23, [7, 20, 21, 22], 10);
  }

  /**
   * Injects one bit into all three registers simultaneously (no pre-clock).
   * Used during key and frame loading phases.
   */
  mixBit(bit: number): void {
    this.r1.inject(bit);
    this.r2.inject(bit);
    this.r3.inject(bit);
  }

  /**
   * Full A5/1 initialization sequence:
   * 1. Reset all registers to zero.
   * 2. Key mixing: 64 inject cycles (one per key bit), no pre-clock.
   * 3. Frame mixing: 22 inject cycles (one per frame bit), no pre-clock.
   * 4. Warm-up: 100 majority-clocked cycles, output discarded.
   *
   * @param key   64-bit key as an array of 0/1 values (MSB first)
   * @param frame 22-bit frame number as an array of 0/1 values (MSB first)
   */
  initialize(key: number[], frame: number[]): void {
    this.reset();

    // Phase 1: Key mixing (64 inject cycles — no pre-clock per bit)
    for (let i = 0; i < 64; i++) {
      this.mixBit(key[i] ?? 0);
    }

    // Phase 2: Frame mixing (22 inject cycles — no pre-clock per bit)
    for (let i = 0; i < 22; i++) {
      this.mixBit(frame[i] ?? 0);
    }

    // Phase 3: Warm-up (100 majority-clocked cycles, output discarded)
    for (let i = 0; i < 100; i++) {
      this.step();
    }
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Converts a UTF-8 string to an array of bits (MSB first per byte).
 */
export function stringToBits(str: string): number[] {
  const bits: number[] = [];
  for (let i = 0; i < str.length; i++) {
    const charCode = str.charCodeAt(i);
    for (let j = 7; j >= 0; j--) {
      bits.push((charCode >> j) & 1);
    }
  }
  return bits;
}

/**
 * Converts an array of bits (MSB first per byte) back to a UTF-8 string.
 */
export function bitsToString(bits: number[]): string {
  let str = "";
  for (let i = 0; i < bits.length; i += 8) {
    let charCode = 0;
    for (let j = 0; j < 8; j++) {
      if (bits[i + j]) charCode |= 1 << (7 - j);
    }
    str += String.fromCharCode(charCode);
  }
  return str;
}

/**
 * Encrypts (or decrypts — XOR is symmetric) a plaintext string using A5/1.
 *
 * @param plaintext  The message to encrypt
 * @param keyStr     64-bit key as a string (ASCII bytes used as key material)
 * @param frameStr   Frame identifier string (first 22 bits of its ASCII encoding used)
 * @returns          Object with keystream bits, ciphertext bits, hex, and Base64
 */
export function encrypt(
  plaintext: string,
  keyStr: string,
  frameStr: string
): {
  keystreamBits: number[];
  plaintextBits: number[];
  ciphertextBits: number[];
  hex: string;
  base64: string;
} {
  const cipher = new A51();
  const keyBits = stringToBits(keyStr).slice(0, 64);
  const frameBits = stringToBits(frameStr).slice(0, 22);

  cipher.initialize(keyBits, frameBits);

  const plaintextBits = stringToBits(plaintext);
  const keystreamBits: number[] = [];

  for (let i = 0; i < plaintextBits.length; i++) {
    keystreamBits.push(cipher.generateBit());
  }

  const ciphertextBits = plaintextBits.map((b, i) => b ^ keystreamBits[i]);

  // Pack bits into bytes
  const bytes: number[] = [];
  for (let i = 0; i < ciphertextBits.length; i += 8) {
    let byte = 0;
    for (let b = 0; b < 8; b++) {
      byte = (byte << 1) | (ciphertextBits[i + b] ?? 0);
    }
    bytes.push(byte);
  }

  const hex = bytes.map((b) => b.toString(16).padStart(2, "0")).join(" ").toUpperCase();
  const base64 = btoa(String.fromCharCode(...bytes));

  return { keystreamBits, plaintextBits, ciphertextBits, hex, base64 };
}