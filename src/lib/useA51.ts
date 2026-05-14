import { useState, useCallback, useRef } from 'react'
import { A51, stringToBits, bitsToString, LFSRStepInfo } from './a51'

export type A51Step = 
  | 'idle'
  | 'mixing_key'
  | 'mixing_frame'
  | 'warming_up'
  | 'generating'

interface HistoryState {
  r1State: number[]
  r2State: number[]
  r3State: number[]
  r1Info: LFSRStepInfo
  r2Info: LFSRStepInfo
  r3Info: LFSRStepInfo
  keystream: number[]
  currentStep: A51Step
  iteration: number
  activeBit: number | null
  lastAction: string
}

export function useA51() {
  const [r1State, setR1State] = useState<number[]>([])
  const [r2State, setR2State] = useState<number[]>([])
  const [r3State, setR3State] = useState<number[]>([])
  const [r1Info, setR1Info] = useState<LFSRStepInfo | null>(null)
  const [r2Info, setR2Info] = useState<LFSRStepInfo | null>(null)
  const [r3Info, setR3Info] = useState<LFSRStepInfo | null>(null)
  const [keystream, setKeystream] = useState<number[]>([])
  const [currentStep, setCurrentStep] = useState<A51Step>('idle')
  const [iteration, setIteration] = useState(0)
  const [activeBit, setActiveBit] = useState<number | null>(null)
  const [lastAction, setLastAction] = useState<string>('')
  
  const historyRef = useRef<HistoryState[]>([])
  const keyBitsRef = useRef<number[]>([])
  const frameBitsRef = useRef<number[]>([])
  const a51Ref = useRef<A51 | null>(null)

  const updateStates = () => {
    if (!a51Ref.current) return
    setR1State([...a51Ref.current.r1.state])
    setR2State([...a51Ref.current.r2.state])
    setR3State([...a51Ref.current.r3.state])
    setR1Info({...a51Ref.current.r1.lastStepInfo})
    setR2Info({...a51Ref.current.r2.lastStepInfo})
    setR3Info({...a51Ref.current.r3.lastStepInfo})
  }

  const pushHistory = useCallback(() => {
    if (!a51Ref.current) return
    historyRef.current.push({
      r1State: [...r1State],
      r2State: [...r2State],
      r3State: [...r3State],
      r1Info: {...a51Ref.current.r1.lastStepInfo},
      r2Info: {...a51Ref.current.r2.lastStepInfo},
      r3Info: {...a51Ref.current.r3.lastStepInfo},
      keystream: [...keystream],
      currentStep,
      iteration,
      activeBit,
      lastAction
    })
  }, [r1State, r2State, r3State, keystream, currentStep, iteration, activeBit, lastAction])

  const startInitialization = useCallback((key: string, frame: string) => {
    keyBitsRef.current = stringToBits(key).slice(0, 64)
    frameBitsRef.current = stringToBits(frame).slice(0, 22)
    
    const engine = new A51()
    engine.reset()
    a51Ref.current = engine
    
    historyRef.current = []
    updateStates()
    setKeystream([])
    setIteration(0)
    setActiveBit(keyBitsRef.current[0])
    setCurrentStep('mixing_key')
    setLastAction('Protocol reset. Ready to mix key bits.')
  }, [])

  const fastInitialize = useCallback((key: string, frame: string) => {
    const kBits = stringToBits(key).slice(0, 64)
    const fBits = stringToBits(frame).slice(0, 22)
    
    const engine = new A51()
    engine.initialize(kBits, fBits)
    a51Ref.current = engine
    
    historyRef.current = []
    updateStates()
    setKeystream([])
    setIteration(0)
    setActiveBit(null)
    setCurrentStep('generating')
    setLastAction('Fast initialization complete. Ready to generate keystream.')
  }, [])

  const nextStep = useCallback(() => {
    if (!a51Ref.current) return

    pushHistory()

    let nextBit: number | null = null
    let action = ''

    switch (currentStep) {
      case 'mixing_key':
        if (iteration < 64) {
          const bitToMix = keyBitsRef.current[iteration]
          a51Ref.current.mixBit(bitToMix)
          action = `Mixed key bit ${iteration} (value: ${bitToMix}) into all registers.`
          
          const nextIter = iteration + 1
          setIteration(nextIter)
          
          if (nextIter < 64) {
            nextBit = keyBitsRef.current[nextIter]
          } else {
            setCurrentStep('mixing_frame')
            setIteration(0)
            nextBit = frameBitsRef.current[0]
            action += " Key mixing complete. Starting frame mixing."
          }
        }
        break
      case 'mixing_frame':
        if (iteration < 22) {
          const bitToMix = frameBitsRef.current[iteration]
          a51Ref.current.mixBit(bitToMix)
          action = `Mixed frame bit ${iteration} (value: ${bitToMix}) into all registers.`
          
          const nextIter = iteration + 1
          setIteration(nextIter)
          
          if (nextIter < 22) {
            nextBit = frameBitsRef.current[nextIter]
          } else {
            setCurrentStep('warming_up')
            setIteration(0)
            nextBit = null
            action += " Frame mixing complete. Starting warm-up."
          }
        }
        break
      case 'warming_up':
        if (iteration < 100) {
          const b1 = a51Ref.current.r1.getClockBitValue()
          const b2 = a51Ref.current.r2.getClockBitValue()
          const b3 = a51Ref.current.r3.getClockBitValue()
          const majority = (b1 + b2 + b3) >= 2 ? 1 : 0
          
          const clocked = []
          if (b1 === majority) clocked.push('R1')
          if (b2 === majority) clocked.push('R2')
          if (b3 === majority) clocked.push('R3')
          
          a51Ref.current.step()
          action = `Warm-up cycle ${iteration}: Majority was ${majority}. Clocked registers: ${clocked.join(', ')}.`
          
          const nextIter = iteration + 1
          setIteration(nextIter)
          if (nextIter === 100) {
            setCurrentStep('generating')
            setIteration(0)
            action += " Warm-up complete. Ready to generate output bits."
          }
        }
        nextBit = null
        break
      case 'generating':
        const b1g = a51Ref.current.r1.getClockBitValue()
        const b2g = a51Ref.current.r2.getClockBitValue()
        const b3g = a51Ref.current.r3.getClockBitValue()
        const majorityG = (b1g + b2g + b3g) >= 2 ? 1 : 0
        
        const bit = a51Ref.current.generateBit()
        setKeystream(prev => [...prev, bit])
        setIteration(i => i + 1)
        action = `Generated bit ${bit}. Majority was ${majorityG}. Registers clocked accordingly.`
        nextBit = null
        break
    }
    
    setLastAction(action)
    setActiveBit(nextBit)
    updateStates()
  }, [currentStep, iteration, pushHistory])

  const prevStep = useCallback(() => {
    const prevState = historyRef.current.pop()
    if (!prevState) return

    setR1State(prevState.r1State)
    setR2State(prevState.r2State)
    setR3State(prevState.r3State)
    setR1Info(prevState.r1Info)
    setR2Info(prevState.r2Info)
    setR3Info(prevState.r3Info)
    setKeystream(prevState.keystream)
    setCurrentStep(prevState.currentStep)
    setIteration(prevState.iteration)
    setActiveBit(prevState.activeBit)
    setLastAction(prevState.lastAction)

    // Restore internal engine state
    if (a51Ref.current) {
      a51Ref.current.r1.state = [...prevState.r1State]
      a51Ref.current.r2.state = [...prevState.r2State]
      a51Ref.current.r3.state = [...prevState.r3State]
      a51Ref.current.r1.lastStepInfo = {...prevState.r1Info}
      a51Ref.current.r2.lastStepInfo = {...prevState.r2Info}
      a51Ref.current.r3.lastStepInfo = {...prevState.r3Info}
    }
  }, [])

  return {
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
    canGoBack: historyRef.current.length > 0,
    startInitialization,
    fastInitialize,
    nextStep,
    prevStep,
  }
}
