import type * as THREE from 'three';
import type { WorldTrackId } from './world-catalog';
import { getWorldMeta } from './world-catalog';
import { buildWorldSpline } from './splines';

export interface WorldSceneBundle {
  curve: THREE.CatmullRomCurve3;
  progressMarker: THREE.Mesh;
  leaderLight: THREE.PointLight;
  dispose: () => void;
  update: (timeSec: number, raceProgress: number) => void;
}

interface BuildArgs {
  THREE: typeof import('three');
  scene: THREE.Scene;
  worldId: WorldTrackId;
  textureLoader: THREE.TextureLoader;
}

function addSkyDome(
  THREE: typeof import('three'),
  scene: THREE.Scene,
  texture: THREE.Texture,
  radius = 95,
): THREE.Mesh {
  const geo = new THREE.SphereGeometry(radius, 48, 32);
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const dome = new THREE.Mesh(geo, mat);
  dome.position.y = -8;
  scene.add(dome);
  return dome;
}

function addTrack(
  THREE: typeof import('three'),
  scene: THREE.Scene,
  curve: THREE.CatmullRomCurve3,
  tubeColor: string,
  railColor: string,
  emissiveIntensity: number,
): { tube: THREE.Mesh; rails: THREE.Mesh[]; tubeGeo: THREE.BufferGeometry; railGeo: THREE.BufferGeometry } {
  const tubeGeo = new THREE.TubeGeometry(curve, 220, 1.25, 12, false);
  const tubeMat = new THREE.MeshStandardMaterial({
    color: tubeColor,
    emissive: tubeColor,
    emissiveIntensity: emissiveIntensity * 0.35,
    metalness: 0.55,
    roughness: 0.35,
  });
  const tube = new THREE.Mesh(tubeGeo, tubeMat);
  scene.add(tube);

  const railGeo = new THREE.TubeGeometry(curve, 220, 0.1, 6, false);
  const railMat = new THREE.MeshStandardMaterial({
    color: railColor,
    emissive: railColor,
    emissiveIntensity: emissiveIntensity,
    metalness: 0.15,
    roughness: 0.25,
  });

  const leftRail = new THREE.Mesh(railGeo, railMat);
  leftRail.position.y = 0.65;
  scene.add(leftRail);

  const rightRail = leftRail.clone();
  rightRail.position.y = -0.65;
  scene.add(rightRail);

  return { tube, rails: [leftRail, rightRail], tubeGeo, railGeo };
}

function scatterRocks(
  THREE: typeof import('three'),
  scene: THREE.Scene,
  count: number,
  color: number,
  spread: number,
  yBase: number,
): THREE.InstancedMesh {
  const geo = new THREE.DodecahedronGeometry(1, 0);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.85,
    metalness: 0.1,
    flatShading: true,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i += 1) {
    const s = 0.6 + Math.random() * 2.8;
    dummy.position.set(
      (Math.random() - 0.5) * spread,
      yBase + (Math.random() - 0.5) * 4,
      (Math.random() - 0.5) * spread,
    );
    dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);
  return mesh;
}

function addParticleField(
  THREE: typeof import('three'),
  scene: THREE.Scene,
  count: number,
  color: number,
  spread: number,
  yRange: [number, number],
): THREE.Points {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * spread;
    positions[i * 3 + 1] = yRange[0] + Math.random() * (yRange[1] - yRange[0]);
    positions[i * 3 + 2] = (Math.random() - 0.5) * spread;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color,
    size: 0.35,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  scene.add(points);
  return points;
}

function addLavaPlanes(THREE: typeof import('three'), scene: THREE.Scene): THREE.Mesh[] {
  const planes: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i += 1) {
    const geo = new THREE.PlaneGeometry(28 + i * 6, 18 + i * 4);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xff4400,
      emissive: 0xff6600,
      emissiveIntensity: 1.8,
      roughness: 0.4,
      metalness: 0.2,
      side: THREE.DoubleSide,
    });
    const plane = new THREE.Mesh(geo, mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set((i - 1.5) * 16, -28 - i * 2, -20 - i * 8);
    scene.add(plane);
    planes.push(plane);

    const light = new THREE.PointLight(0xff5500, 2.5, 40, 2);
    light.position.copy(plane.position);
    light.position.y += 2;
    scene.add(light);
  }
  return planes;
}

function addIceShards(THREE: typeof import('three'), scene: THREE.Scene): THREE.InstancedMesh {
  const geo = new THREE.ConeGeometry(0.5, 3.5, 4);
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xacedff,
    emissive: 0x4cd7f6,
    emissiveIntensity: 0.4,
    metalness: 0.1,
    roughness: 0.05,
    transmission: 0.55,
    transparent: true,
    thickness: 0.8,
  });
  const count = 48;
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i += 1) {
    dummy.position.set(
      (Math.random() - 0.5) * 50,
      -20 + Math.random() * 30,
      (Math.random() - 0.5) * 50,
    );
    dummy.rotation.set(Math.random(), Math.random(), Math.random());
    dummy.scale.set(0.5 + Math.random(), 1 + Math.random() * 2, 0.5 + Math.random());
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);
  return mesh;
}

function addTreeColumns(THREE: typeof import('three'), scene: THREE.Scene): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3d2817, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x1a6b32,
    emissive: 0x0a4020,
    emissiveIntensity: 0.25,
    roughness: 0.7,
  });

  for (let i = 0; i < 24; i += 1) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 6 + Math.random() * 4, 6), trunkMat);
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(2.5 + Math.random(), 8, 8), leafMat);
    trunk.position.set((Math.random() - 0.5) * 70, -8 + Math.random() * 8, (Math.random() - 0.5) * 70);
    canopy.position.copy(trunk.position);
    canopy.position.y += 4;
    group.add(trunk, canopy);
  }
  scene.add(group);
  return group;
}

function addDunes(THREE: typeof import('three'), scene: THREE.Scene): THREE.Mesh[] {
  const dunes: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i += 1) {
    const geo = new THREE.SphereGeometry(10 + i * 2, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2.2);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xc9a227,
      roughness: 0.95,
      metalness: 0.05,
    });
    const dune = new THREE.Mesh(geo, mat);
    dune.position.set((i - 2.5) * 18, -32, -15 - i * 10);
    dune.scale.set(1.8, 0.55, 1.2);
    scene.add(dune);
    dunes.push(dune);
  }
  return dunes;
}

function addCitySilhouette(THREE: typeof import('three'), scene: THREE.Scene, neon: boolean): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: neon ? 0x12082a : 0x1a1038,
    emissive: neon ? 0x7c3aed : 0x2a1455,
    emissiveIntensity: neon ? 0.6 : 0.25,
    roughness: 0.5,
    metalness: 0.4,
  });

  for (let i = 0; i < 20; i += 1) {
    const h = 6 + Math.random() * 18;
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(2 + Math.random() * 3, h, 2 + Math.random() * 3),
      mat,
    );
    building.position.set((i - 10) * 4.5, -36 + h / 2, -40 - Math.random() * 20);
    group.add(building);

    if (neon && Math.random() > 0.4) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(building.scale.x + 0.1, 0.15, 0.15),
        new THREE.MeshStandardMaterial({
          color: Math.random() > 0.5 ? 0x00f5ff : 0xd2bbff,
          emissive: Math.random() > 0.5 ? 0x00f5ff : 0xd2bbff,
          emissiveIntensity: 2,
        }),
      );
      strip.position.copy(building.position);
      strip.position.y += h * 0.3;
      group.add(strip);
    }
  }
  scene.add(group);
  return group;
}

export function buildWorldScene(args: BuildArgs): Promise<WorldSceneBundle> {
  const { THREE, scene, worldId, textureLoader } = args;
  const meta = getWorldMeta(worldId);
  const disposables: Array<() => void> = [];

  scene.background = new THREE.Color(meta.fog);
  scene.fog = new THREE.FogExp2(meta.fog, worldId === 'kigali_neon' ? 0.028 : 0.022);

  return new Promise((resolve, reject) => {
    textureLoader.load(
      meta.backdrop,
      (backdropTex) => {
        backdropTex.colorSpace = THREE.SRGBColorSpace;
        const dome = addSkyDome(THREE, scene, backdropTex);
        disposables.push(() => {
          dome.geometry.dispose();
          (dome.material as THREE.Material).dispose();
          backdropTex.dispose();
        });

        const spline = buildWorldSpline(worldId);
        const curvePoints = spline.map((p) => new THREE.Vector3(p.x, p.y, p.z));
        const curve = new THREE.CatmullRomCurve3(curvePoints);

        const tubeColor =
          worldId === 'volcano_descent'
            ? '#1a0a08'
            : worldId === 'rainforest_rush'
              ? '#3a4a38'
              : worldId === 'glacier_run'
                ? '#8ecae6'
                : worldId === 'sahara_sprint'
                  ? '#c9a227'
                  : '#1a1038';

        const { tube, rails, tubeGeo, railGeo } = addTrack(
          THREE,
          scene,
          curve,
          tubeColor,
          meta.rail,
          worldId === 'kigali_neon' || worldId === 'volcano_descent' ? 1.8 : 1.35,
        );
        disposables.push(() => {
          tubeGeo.dispose();
          railGeo.dispose();
          (tube.material as THREE.Material).dispose();
          rails.forEach((r) => (r.material as THREE.Material).dispose());
        });

        const progressMarker = new THREE.Mesh(
          new THREE.SphereGeometry(0.4, 12, 12),
          new THREE.MeshStandardMaterial({
            color: meta.accent,
            emissive: meta.accent,
            emissiveIntensity: 2,
          }),
        );
        scene.add(progressMarker);

        const leaderLight = new THREE.PointLight(meta.accent, 2.4, 32, 2);
        scene.add(leaderLight);

        const amb = new THREE.AmbientLight(meta.accent, 0.35);
        scene.add(amb);
        const key = new THREE.DirectionalLight('#ffffff', worldId === 'sahara_sprint' ? 1.8 : 1.2);
        key.position.set(20, 40, 12);
        scene.add(key);

        let particles: THREE.Points | null = null;
        let props: THREE.Object3D[] = [];

        if (worldId === 'volcano_descent') {
          props.push(scatterRocks(THREE, scene, 60, 0x1a1a1a, 70, -30));
          addLavaPlanes(THREE, scene).forEach((p) => props.push(p));
          particles = addParticleField(THREE, scene, 400, 0xff6600, 80, [-40, 20]);
        } else if (worldId === 'rainforest_rush') {
          props.push(scatterRocks(THREE, scene, 30, 0x4a5a40, 60, -18));
          props.push(addTreeColumns(THREE, scene));
          particles = addParticleField(THREE, scene, 300, 0x88ffaa, 50, [-10, 25]);
        } else if (worldId === 'glacier_run') {
          props.push(addIceShards(THREE, scene));
          particles = addParticleField(THREE, scene, 500, 0xacedff, 70, [-5, 35]);
          const aurora = new THREE.DirectionalLight(0x4cd7f6, 0.6);
          aurora.position.set(-10, 50, -20);
          scene.add(aurora);
        } else if (worldId === 'sahara_sprint') {
          props.push(...addDunes(THREE, scene));
          particles = addParticleField(THREE, scene, 250, 0xffcc66, 60, [-25, 5]);
        } else {
          props.push(addCitySilhouette(THREE, scene, worldId === 'kigali_neon'));
          particles = addParticleField(THREE, scene, 600, 0xd2bbff, 90, [0, 40]);
        }

        resolve({
          curve,
          progressMarker,
          leaderLight,
          dispose: () => {
            disposables.forEach((fn) => fn());
            progressMarker.geometry.dispose();
            (progressMarker.material as THREE.Material).dispose();
            particles?.geometry.dispose();
            (particles?.material as THREE.Material)?.dispose();
            props.forEach((p) => {
              if ('geometry' in p && p.geometry) (p.geometry as THREE.BufferGeometry).dispose();
              if ('material' in p && p.material) {
                const m = p.material as THREE.Material | THREE.Material[];
                if (Array.isArray(m)) m.forEach((x) => x.dispose());
                else m.dispose();
              }
            });
          },
          update: (timeSec, raceProgress) => {
            progressMarker.position.copy(curve.getPointAt(Math.min(0.999, raceProgress)));
            if (particles) {
              particles.rotation.y = timeSec * 0.02;
            }
            props.forEach((p, i) => {
              p.rotation.y = timeSec * (0.01 + i * 0.002);
            });
          },
        });
      },
      undefined,
      (err) => reject(err),
    );
  });
}
