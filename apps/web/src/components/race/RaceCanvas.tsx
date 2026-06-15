'use client';

import { useEffect, useMemo, useRef } from 'react';
import type { Marble, TelemetryBlob } from '@marble-circuit/shared-types';
import {
  buildCircuitPath,
  drawRaceScene,
  getLeaderProgress,
  projectMarbles,
  type TrackPoint,
} from '@/lib/race-canvas';

interface RaceCanvasProps {
  telemetry: TelemetryBlob | null;
  marbles: Marble[];
  frameIndex: number;
  width?: number;
  height?: number;
}

export function RaceCanvas({
  telemetry,
  marbles,
  frameIndex,
  width = 960,
  height = 540,
}: RaceCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pathRef = useRef<TrackPoint[]>([]);
  const rafRef = useRef<number>(0);

  const path = useMemo(() => buildCircuitPath(width, height), [width, height]);
  pathRef.current = path;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !telemetry) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = (time: number) => {
      const projected = projectMarbles(telemetry, marbles, frameIndex, pathRef.current);
      const leaderProgress = getLeaderProgress(projected);
      drawRaceScene(ctx, width, height, pathRef.current, projected, leaderProgress, time);
      rafRef.current = requestAnimationFrame(render);
    };

    rafRef.current = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafRef.current);
  }, [telemetry, marbles, frameIndex, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '12px' }}
    />
  );
}
