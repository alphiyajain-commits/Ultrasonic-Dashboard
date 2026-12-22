import { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number | null;
  decimals?: number;
  durationMs?: number;
  className?: string;
}

export function AnimatedNumber({
  value,
  decimals = 1,
  durationMs = 650,
  className = '',
}: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = useState<number | null>(value);
  const previousRef = useRef<number | null>(value);

  useEffect(() => {
    if (value === null || !Number.isFinite(value)) {
      previousRef.current = null;
      setDisplayValue(null);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const from = previousRef.current;
    if (from === null || prefersReduced || from === value) {
      previousRef.current = value;
      setDisplayValue(value);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Smooth cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + (value - from) * eased;
      setDisplayValue(next);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        previousRef.current = value;
        setDisplayValue(value);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      previousRef.current = value;
    };
  }, [value, durationMs]);

  if (displayValue === null) {
    return <span className={`font-mono tabular-nums ${className}`}>—</span>;
  }

  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {displayValue.toFixed(decimals)}
    </span>
  );
}
