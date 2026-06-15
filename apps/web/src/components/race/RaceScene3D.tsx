'use client';

import { useEffect, useMemo, useRef } from 'react';
import type { DirectorShotId, Marble, TelemetryBlob } from '@marble-circuit/shared-types';
import type { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import type { Mesh, MeshPhysicalMaterial, Texture, WebGLRenderer } from 'three';
import {
  buildTrackBranchSplines,
  getLeaderPose,
  projectMarbles3D,
  type MarblePose3D,
} from '@/lib/race-track-3d';
import {
  computeCameraRig,
  computeInsetCameraRig,
  smoothCameraRig,
  type CameraRig,
} from '@/lib/director-shots';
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
  secondaryFocusMarbleIds?: string[];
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
  secondaryFocusMarbleIds = [],
  transition = 'ease',
}: RaceScene3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const worldId = resolveWorldTrackId(trackId);
  const branchSplines = useMemo(() => buildTrackBranchSplines(trackId), [trackId]);
  const frameRef = useRef(frameIndex);
  const progressRef = useRef(raceProgress);
  const marblesRef = useRef(marbles);
  const telemetryRef = useRef(telemetry);
  const shotRef = useRef(shotId);
  const focusRef = useRef(focusMarbleIds);
  const secondaryFocusRef = useRef(secondaryFocusMarbleIds);
  const transitionRef = useRef(transition);
  const cameraRigRef = useRef<CameraRig>({
    position: { x: 0, y: 34, z: 42 },
    target: { x: 0, y: 0, z: 0 },
  });
  const insetRigRef = useRef<CameraRig | null>(null);

  frameRef.current = frameIndex;
  progressRef.current = raceProgress;
  marblesRef.current = marbles;
  telemetryRef.current = telemetry;
  shotRef.current = shotId;
  focusRef.current = focusMarbleIds;
  secondaryFocusRef.current = secondaryFocusMarbleIds;
  transitionRef.current = transition;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !telemetry) return;

    let disposed = false;
    let raf = 0;
    let worldBundle: WorldSceneBundle | null = null;
    let composer: EffectComposer | null = null;
    let envTexture: Texture | null = null;
    let renderer: WebGLRenderer | null = null;

    const init = async () => {
      const THREE = await import('three');
      const { EffectComposer } = await import('three/examples/jsm/postprocessing/EffectComposer.js');
      const { RenderPass } = await import('three/examples/jsm/postprocessing/RenderPass.js');
      const { UnrealBloomPass } = await import('three/examples/jsm/postprocessing/UnrealBloomPass.js');
      const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js');

      if (disposed || !mountRef.current) return;

      const width = mount.clientWidth || 960;
      const height = Math.round(width * (9 / 16));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 220);
      camera.position.set(0, 34, 42);

      renderer = new THREE.WebGLRenderer({
        antialias: dpr <= 1.25,
        alpha: false,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.35;
      mount.appendChild(renderer.domElement);

      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const room = new RoomEnvironment();
      envTexture = pmrem.fromScene(room, 0.04).texture;
      scene.environment = envTexture;
      const envIntensity =
        worldId === 'kigali_neon' || worldId === 'volcano_descent' ? 2 : 1.6;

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

      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloomStrength = worldId === 'volcano_descent' || worldId === 'kigali_neon' ? 0.55 : 0.42;
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        bloomStrength,
        0.45,
        0.82,
      );
      composer.addPass(bloomPass);

      const marbleMeshes = new Map<string, { mesh: Mesh; mat: MeshPhysicalMaterial }>();
      const camTarget = new THREE.Vector3();
      const camPos = new THREE.Vector3();

      const resize = () => {
        if (!renderer || !composer) return;
        const w = mount.clientWidth || width;
        const h = Math.round(w * (9 / 16));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        composer.setSize(w, h);
        bloomPass.resolution.set(w, h);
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
          poses = projectMarbles3D(tel, lineup, idx, branchSplines);
        }
        const leader = getLeaderPose(poses);
        const nextRig = computeCameraRig(
          shotRef.current,
          poses,
          focusRef.current,
          timeSec,
          secondaryFocusRef.current,
        );
        cameraRigRef.current = smoothCameraRig(
          cameraRigRef.current,
          nextRig,
          transitionRef.current,
        );
        const nextInset = computeInsetCameraRig(
          shotRef.current,
          poses,
          secondaryFocusRef.current,
        );
        insetRigRef.current = nextInset
          ? smoothCameraRig(
              insetRigRef.current ?? nextInset,
              nextInset,
              transitionRef.current,
            )
          : null;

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
            const geo = new THREE.SphereGeometry(0.78, 32, 32);
            const mat = new THREE.MeshPhysicalMaterial({
              color: pose.color,
              emissive: pose.color,
              emissiveIntensity: 0.35,
              metalness: 0.85,
              roughness: 0.08,
              clearcoat: 1,
              clearcoatRoughness: 0.05,
              envMap: envTexture,
              envMapIntensity: envIntensity,
              reflectivity: 1,
              ior: 1.45,
            });
            const mesh = new THREE.Mesh(geo, mat);
            scene.add(mesh);
            entry = { mesh, mat };
            marbleMeshes.set(pose.id, entry);
          }

          entry.mesh.position.set(pose.position.x, pose.position.y, pose.position.z);
          const scale = 1 + Math.min(0.3, pose.speed * 0.004);
          entry.mesh.scale.setScalar(scale);
          entry.mat.emissiveIntensity = 0.3 + pose.speed * 0.018;
          entry.mat.envMapIntensity = 1.6 + pose.speed * 0.004;
        }

        composer?.render();

        if (renderer && insetRigRef.current && shotRef.current === 'SPLIT_CAM') {
          const w = renderer.domElement.clientWidth;
          const h = renderer.domElement.clientHeight;
          const insetW = Math.round(w * 0.34);
          const insetH = Math.round(h * 0.34);
          const pad = 10;
          camera.position.set(
            insetRigRef.current.position.x,
            insetRigRef.current.position.y,
            insetRigRef.current.position.z,
          );
          camera.lookAt(
            insetRigRef.current.target.x,
            insetRigRef.current.target.y,
            insetRigRef.current.target.z,
          );
          renderer.setScissorTest(true);
          renderer.setViewport(w - insetW - pad, pad, insetW, insetH);
          renderer.setScissor(w - insetW - pad, pad, insetW, insetH);
          renderer.render(scene, camera);
          renderer.setScissorTest(false);
          renderer.setViewport(0, 0, w, h);
          camera.position.copy(camPos);
          camera.lookAt(camTarget);
        }

        raf = requestAnimationFrame(renderLoop);
      };

      raf = requestAnimationFrame(renderLoop);

      return () => {
        window.removeEventListener('resize', resize);
        cancelAnimationFrame(raf);
        worldBundle?.dispose();
        composer?.dispose();
        pmrem.dispose();
        envTexture?.dispose();
        renderer?.dispose();
        marbleMeshes.forEach(({ mesh, mat }) => {
          mesh.geometry.dispose();
          mat.dispose();
        });
        if (renderer && mount.contains(renderer.domElement)) {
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
  }, [telemetry, branchSplines, worldId]);

  return (
    <div className={styles.wrap} ref={mountRef}>
      {!telemetry && <div className={styles.placeholder}>Loading world environment…</div>}
    </div>
  );
}
