import { useEffect, useRef } from 'react';

// Simple Web Audio API synthetic beeps
const playBeep = (type: 'success' | 'error') => {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1);
      gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.1);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(300, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(250, ctx.currentTime + 0.3);
      gainNode.gain.setValueAtTime(0.4, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.3);
    }
  } catch (e) {
    // Ignore audio errors (e.g. browser policy preventing audio before interaction)
  }
};

interface UseBarcodeScannerProps {
  onScan: (barcode: string) => void;
  active?: boolean;
}

export function useBarcodeScanner({ onScan, active = true }: UseBarcodeScannerProps) {
  const bufferRef = useRef('');
  const lastKeyTimeRef = useRef(0);
  
  // A standard scanner types very fast (often <30ms per character).
  // We'll use 50ms as the threshold to allow some buffer but prevent human typing.
  const MAX_INTERVAL = 50; 

  useEffect(() => {
    if (!active) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input or textarea
      if (
        e.target instanceof HTMLInputElement || 
        e.target instanceof HTMLTextAreaElement || 
        (e.target as HTMLElement).isContentEditable
      ) {
        return;
      }

      const currentTime = Date.now();
      
      // If time since last key is too long, reset the buffer (human typing or paused)
      if (currentTime - lastKeyTimeRef.current > MAX_INTERVAL) {
        bufferRef.current = '';
      }
      
      lastKeyTimeRef.current = currentTime;

      if (e.key === 'Enter') {
        if (bufferRef.current.length > 3) {
          // Valid looking barcode, trigger scan
          onScan(bufferRef.current);
          bufferRef.current = '';
          e.preventDefault(); // Prevent accidental form submissions
        }
      } else if (e.key.length === 1) { // Normal character
        bufferRef.current += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onScan, active]);

  return { playBeep };
}
