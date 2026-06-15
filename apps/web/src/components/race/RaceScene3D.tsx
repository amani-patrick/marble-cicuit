'use client';

import { useEffect, useMemo, useRef } from 'react';
import type { DirectorShotId } from '@marble-circuit/shared-types';
import type { Mesh, MeshPhysicalMaterial } from 'three';
import type { Marble, TelemetryBlob } from '@marble-circuit/shared-types';
import {
  buildTrackSpline,
  getLeaderPose,
  projectMarbles3D,
  type MarblePose3D,
} from '@/lib/race-track-3d';
import { computeCameraRig, smoothCameraRig, type CameraRig } from '@/lib/director-shots';
import { buildWorldScene, type WorldSceneBundle } from '@/lib/world-environments/build-world-scene';
import { resolveWorldTrackId } from '@/lib/world-environments/world-catalog';
import styles from './RaceScene3D.module.css';

interface RaceScene3DProps {
  telemetry: TelemetryBlob | null;
  marbles: Marble[];
  frameIndex: number;
  raceProgress: number;
  trackId?: string;
  shotId?: DirectorShotId;
  focusMarbleIds?: string[];
  transition?: 'cut' | 'ease';
  visualTheme?: 'day' | 'neon';
}

export function RaceScene3D({
  telemetry,
  marbles,
  frameIndex,
  raceProgress,
  trackId = 'kigali_circuit',
  shotId = 'CHASE_LEADER',
  focusMarbleIds = [],
  transition = 'ease',
}: RaceScene3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const worldId = resolveWorldTrackId(trackId);
  const spline = useMemo(() => buildTrackSpline(trackId), [trackId]);
  const frameRef = useRef(frameIndex);
  const progressRef = useRef(raceProgress);
  const marblesRef = useRef(marbles);
  const telemetryRef = useRef(telemetry);
  const shotRef = useRef(shotId);
  const focusRef = useRef(focusMarbleIds);
  const transitionRef = useRef(transition);
  const cameraRigRef = useRef<CameraRig>({
    position: { x: 0, y: 34, z: 42 },
    target: { x: 0, y: 0, z: 0 },
  });

  frameRef.current = frameIndex;
  progressRef.current = raceProgress;
  marblesRef.current = marbles;
  telemetryRef.current = telemetry;
  shotRef.current = shotId;
  focusRef.current = focusMarbleIds;
  transitionRef.current = transition;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !telemetry) return;

    let disposed = false;
    let raf = 0;
    let worldBundle: WorldSceneBundle | null = null;

    const init = async () => {
      const THREE = await import('three');
      if (disposed || !mountRef.current) return;

      const width = mount.clientWidth || 960;
      const height = Math.round(width * (9 / 16));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 220);
      camera.position.set(0, 34, 42);

      const renderer = new THREE.WebGLRenderer({
        antialias: dpr <= 1.25,
        alpha: false,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.25;
      mount.appendChild(renderer.domElement);

      const textureLoader = new THREE.TextureLoader();
      try {
        worldBundle = await buildWorldScene({
          THREE,
          scene,
          worldId,
          textureLoader,
        });
      } catch {
        worldBundle = null;
      }

      const marbleMeshes = new Map<string, { mesh: Mesh; mat: MeshPhysicalMaterial }>();
      const camTarget = new THREE.Vector3();
      const camPos = new THREE.Vector3();

      const resize = () => {
        const w = mount.clientWidth || width;
        const h = Math.round(w * (9 / 16));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };

      window.addEventListener('resize', resize);

      const renderLoop = (time: number) => {
        const tel = telemetryRef.current;
        const lineup = marblesRef.current;
        const idx = frameRef.current;
        const raceProg = progressRef.current;
        const timeSec = time * 0.001;

        worldBundle?.update(timeSec, raceProg);

        let poses: MarblePose3D[] = [];
        if (tel && lineup.length) {
          poses = projectMarbles3D(tel, lineup, idx, spline);
        }
        const leader = getLeaderPose(poses);
        const nextRig = computeCameraRig(shotRef.current, poses, focusRef.current, timeSec);
        cameraRigRef.current = smoothCameraRig(
          cameraRigRef.current,
          nextRig,
          transitionRef.current,
        );

        camPos.set(
          cameraRigRef.current.position.x,
          cameraRigRef.current.position.y,
          cameraRigRef.current.position.z,
        );
        camTarget.set(
          cameraRigRef.current.target.x,
          cameraRigRef.current.target.y,
          cameraRigRef.current.target.z,
        );
        camera.position.copy(camPos);
        camera.lookAt(camTarget);

        if (leader && worldBundle) {
          worldBundle.leaderLight.position.set(
            leader.position.x,
            leader.position.y + 3,
            leader.position.z,
          );
        }

        for (const pose of poses) {
          let entry = marbleMeshes.get(pose.id);
          if (!entry) {
            const geo = new THREE.SphereGeometry(0.78, 24, 24);
            const mat = new THREE.MeshPhysicalMaterial({
              color: pose.color,
              emissive: pose.color,
              emissiveIntensity: 0.45,
              metalness: 0.72,
              roughness: 0.12,
              clearcoat: 1,
              clearcoatRoughness: 0.08,
              envMapIntensity: 1.2,
            });
            const mesh = new THREE.Mesh(geo, mat);
            scene.add(mesh);
            entry = { mesh, mat };
            marbleMeshes.set(pose.id, entry);
          }

          entry.mesh.position.set(pose.position.x, pose.position.y, pose.position.z);
          const scale = 1 + Math.min(0.3, pose.speed * 0.004);
          entry.mesh.scale.setScalar(scale);
          entry.mat.emissiveIntensity = 0.4 + pose.speed * 0.015;
        }

        renderer.render(scene, camera);
        raf = requestAnimationFrame(renderLoop);
      };

      raf = requestAnimationFrame(renderLoop);

      return () => {
        window.removeEventListener('resize', resize);
        cancelAnimationFrame(raf);
        worldBundle?.dispose();
        renderer.dispose();
        marbleMeshes.forEach(({ mesh, mat }) => {
          mesh.geometry.dispose();
          mat.dispose();
        });
        if (mount.contains(renderer.domElement)) {
          mount.removeChild(renderer.domElement);
        }
      };
    };

    let cleanup: (() => void) | undefined;
    void init().then((fn) => {
      cleanup = fn;
    });

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [telemetry, spline, worldId]);

  return (
    <div className={styles.wrap} ref={mountRef}>
      {!telemetry && <div className={styles.placeholder}>Loading world environment…</div>}
    </div>
  );
}
