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
import styles from './RaceScene3D.module.css';

interface RaceScene3DProps {
  telemetry: TelemetryBlob | null;
  marbles: Marble[];
  frameIndex: number;
  raceProgress: number;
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
  shotId = 'CHASE_LEADER',
  focusMarbleIds = [],
  transition = 'ease',
  visualTheme = 'day',
}: RaceScene3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const spline = useMemo(() => buildTrackSpline(), []);
  const frameRef = useRef(frameIndex);
  const progressRef = useRef(raceProgress);
  const marblesRef = useRef(marbles);
  const telemetryRef = useRef(telemetry);
  const shotRef = useRef(shotId);
  const focusRef = useRef(focusMarbleIds);
  const transitionRef = useRef(transition);
  const themeRef = useRef(visualTheme);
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
  themeRef.current = visualTheme;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !telemetry) return;

    let disposed = false;
    let raf = 0;

    const init = async () => {
      const THREE = await import('three');
      if (disposed || !mountRef.current) return;

      const width = mount.clientWidth || 960;
      const height = Math.round(width * (9 / 16));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      const neon = themeRef.current === 'neon';
      const bg = neon ? '#020208' : '#050510';
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(bg);
      scene.fog = new THREE.FogExp2(bg, neon ? 0.032 : 0.028);

      const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 220);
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
      renderer.toneMappingExposure = 1.15;
      mount.appendChild(renderer.domElement);

      scene.add(new THREE.AmbientLight(neon ? '#ff00aa' : '#9b59ff', neon ? 0.42 : 0.35));

      const keyLight = new THREE.DirectionalLight(neon ? '#00f5ff' : '#f5c542', 1.4);
      keyLight.position.set(20, 40, 12);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(neon ? '#bf5fff' : '#39ff88', neon ? 0.75 : 0.55);
      rimLight.position.set(-24, 18, -16);
      scene.add(rimLight);

      const starsGeo = new THREE.BufferGeometry();
      const starCount = 900;
      const positions = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i += 1) {
        positions[i * 3] = (Math.random() - 0.5) * 180;
        positions[i * 3 + 1] = Math.random() * 60 - 10;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 180;
      }
      starsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const starsMat = new THREE.PointsMaterial({
        color: '#c8b6ff',
        size: 0.35,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      });
      scene.add(new THREE.Points(starsGeo, starsMat));

      const curvePoints = spline.map((p) => new THREE.Vector3(p.x, p.y, p.z));
      const curve = new THREE.CatmullRomCurve3(curvePoints);
      const tubeGeo = new THREE.TubeGeometry(curve, 220, 1.15, 10, false);
      const tubeMat = new THREE.MeshStandardMaterial({
        color: neon ? '#1a0533' : '#12082a',
        emissive: neon ? '#6600cc' : '#2a1455',
        emissiveIntensity: neon ? 0.75 : 0.45,
        metalness: 0.35,
        roughness: 0.55,
      });
      scene.add(new THREE.Mesh(tubeGeo, tubeMat));

      const railGeo = new THREE.TubeGeometry(curve, 220, 0.08, 6, false);
      const railMat = new THREE.MeshStandardMaterial({
        color: neon ? '#00f5ff' : '#39ff88',
        emissive: neon ? '#00f5ff' : '#39ff88',
        emissiveIntensity: neon ? 1.6 : 1.2,
        metalness: 0.2,
        roughness: 0.3,
      });
      const leftRail = new THREE.Mesh(railGeo, railMat);
      leftRail.position.y = 0.55;
      scene.add(leftRail);

      const rightRail = leftRail.clone();
      rightRail.position.y = -0.55;
      scene.add(rightRail);

      const progressMarker = new THREE.Mesh(
        new THREE.SphereGeometry(0.35, 12, 12),
        new THREE.MeshStandardMaterial({
          color: '#f5c542',
          emissive: '#f5c542',
          emissiveIntensity: 1.5,
        }),
      );
      scene.add(progressMarker);

      const marbleMeshes = new Map<string, { mesh: Mesh; mat: MeshPhysicalMaterial }>();

      const leaderLight = new THREE.PointLight('#f5c542', 2.2, 28, 2);
      scene.add(leaderLight);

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

        let poses: MarblePose3D[] = [];
        if (tel && lineup.length) {
          poses = projectMarbles3D(tel, lineup, idx, spline);
        }
        const leader = getLeaderPose(poses);
        const timeSec = time * 0.001;
        const nextRig = computeCameraRig(
          shotRef.current,
          poses,
          focusRef.current,
          timeSec,
        );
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

        if (leader) {
          leaderLight.position.set(
            leader.position.x,
            leader.position.y + 3,
            leader.position.z,
          );
        }

        progressMarker.position.copy(curve.getPointAt(Math.min(0.999, raceProg)));

        for (const pose of poses) {
          let entry = marbleMeshes.get(pose.id);
          if (!entry) {
            const geo = new THREE.SphereGeometry(0.72, 16, 16);
            const mat = new THREE.MeshPhysicalMaterial({
              color: pose.color,
              emissive: pose.color,
              emissiveIntensity: 0.35,
              metalness: 0.65,
              roughness: 0.18,
              clearcoat: 1,
              clearcoatRoughness: 0.12,
            });
            const mesh = new THREE.Mesh(geo, mat);
            scene.add(mesh);
            entry = { mesh, mat };
            marbleMeshes.set(pose.id, entry);
          }

          entry.mesh.position.set(pose.position.x, pose.position.y, pose.position.z);
          const scale = 1 + Math.min(0.25, pose.speed * 0.004);
          entry.mesh.scale.setScalar(scale);
          entry.mat.emissiveIntensity = 0.35 + pose.speed * 0.012;
        }

        renderer.render(scene, camera);
        raf = requestAnimationFrame(renderLoop);
      };

      raf = requestAnimationFrame(renderLoop);

      return () => {
        window.removeEventListener('resize', resize);
        cancelAnimationFrame(raf);
        renderer.dispose();
        tubeGeo.dispose();
        tubeMat.dispose();
        railGeo.dispose();
        railMat.dispose();
        starsGeo.dispose();
        starsMat.dispose();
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
  }, [telemetry, spline, visualTheme]);

  return (
    <div className={styles.wrap} ref={mountRef}>
      {!telemetry && <div className={styles.placeholder}>Initializing 3D track…</div>}
    </div>
  );
}
