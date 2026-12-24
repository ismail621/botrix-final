import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ThreeMFLoader } from 'three/examples/jsm/loaders/3MFLoader.js';
import type { Parsed3DModel } from '../types';

export const PREVIEW_3D_EXTENSIONS = ['stl', 'obj', '3mf', 'gltf', 'glb'];
export const MANUAL_3D_EXTENSIONS = ['step', 'stp', 'iges', 'igs', 'sldprt', 'f3d', 'zip', 'rar'];

function computeGeometryMetrics(geometry: THREE.BufferGeometry): {
  volumeMm3: number;
  surfaceAreaMm2: number;
  triangleCount: number;
} {
  const pos = geometry.attributes.position;
  if (!pos) return { volumeMm3: 0, surfaceAreaMm2: 0, triangleCount: 0 };

  const index = geometry.index;
  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const cross = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();

  let signedVolume = 0;
  let surfaceArea = 0;
  const triCount = index ? Math.floor(index.count / 3) : Math.floor(pos.count / 3);

  for (let i = 0; i < triCount; i++) {
    const a = index ? index.getX(i * 3) : i * 3;
    const b = index ? index.getX(i * 3 + 1) : i * 3 + 1;
    const c = index ? index.getX(i * 3 + 2) : i * 3 + 2;

    v0.fromBufferAttribute(pos, a);
    v1.fromBufferAttribute(pos, b);
    v2.fromBufferAttribute(pos, c);

    // Signed tetrahedron volume
    cross.crossVectors(v1, v2);
    signedVolume += v0.dot(cross) / 6.0;

    // Triangle area
    e1.subVectors(v1, v0);
    e2.subVectors(v2, v0);
    cross.crossVectors(e1, e2);
    surfaceArea += cross.length() * 0.5;
  }

  return {
    volumeMm3: Math.abs(signedVolume),
    surfaceAreaMm2: surfaceArea,
    triangleCount: triCount,
  };
}

function measureObject(object: THREE.Object3D, unitScale: number): {
  volumeCm3: number;
  surfaceAreaCm2: number;
  dimensionsMm: { x: number; y: number; z: number };
  triangleCount: number;
} {
  object.updateMatrixWorld(true);
  let totalVolMm3 = 0;
  let totalAreaMm2 = 0;
  let totalTriangles = 0;

  object.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      const geom = mesh.geometry.clone();
      geom.applyMatrix4(mesh.matrixWorld);
      if (unitScale !== 1) {
        geom.scale(unitScale, unitScale, unitScale);
      }
      const m = computeGeometryMetrics(geom);
      totalVolMm3 += m.volumeMm3;
      totalAreaMm2 += m.surfaceAreaMm2;
      totalTriangles += m.triangleCount;
      geom.dispose();
    }
  });

  const box = new THREE.Box3().setFromObject(object);
  const size = new THREE.Vector3();
  box.getSize(size);
  size.multiplyScalar(unitScale);

  // Fallback for open/non-manifold meshes where signed volume might collapse near zero
  const boxVolumeMm3 = size.x * size.y * size.z;
  const effectiveVolMm3 =
    totalVolMm3 > 0.1 ? totalVolMm3 : Math.max(100, boxVolumeMm3 * 0.35);

  return {
    volumeCm3: Math.round((effectiveVolMm3 / 1000) * 100) / 100,
    surfaceAreaCm2: Math.round((totalAreaMm2 / 100) * 100) / 100,
    dimensionsMm: {
      x: Math.round(size.x * 10) / 10,
      y: Math.round(size.y * 10) / 10,
      z: Math.round(size.z * 10) / 10,
    },
    triangleCount: totalTriangles,
  };
}

export async function parse3DFile(
  file: File,
  unitScale = 1
): Promise<{ model: Parsed3DModel; object: THREE.Object3D | null }> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const buffer = await file.arrayBuffer();
  const warnings: string[] = [];

  if (!PREVIEW_3D_EXTENSIONS.includes(ext)) {
    return {
      model: {
        fileName: file.name,
        fileSizeBytes: file.size,
        extension: ext.toUpperCase() || 'FILE',
        supportedForPreview: false,
        volumeCm3: 0,
        surfaceAreaCm2: 0,
        dimensionsMm: { x: 0, y: 0, z: 0 },
        triangleCount: 0,
        estimatedWeightSolidG: 0,
        warnings: [
          'This CAD format requires manual engineering review. Upload it to receive an accurate quote from Botrix team.',
        ],
      },
      object: null,
    };
  }

  let object: THREE.Object3D;

  if (ext === 'stl') {
    const loader = new STLLoader();
    const geometry = loader.parse(buffer);
    geometry.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      color: 0x00d4ff,
      metalness: 0.25,
      roughness: 0.38,
    });
    object = new THREE.Mesh(geometry, mat);
  } else if (ext === 'obj') {
    const text = new TextDecoder().decode(buffer);
    const loader = new OBJLoader();
    object = loader.parse(text);
    object.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        (child as THREE.Mesh).material = new THREE.MeshStandardMaterial({
          color: 0x00d4ff,
          metalness: 0.22,
          roughness: 0.4,
        });
      }
    });
  } else if (ext === '3mf') {
    const loader = new ThreeMFLoader();
    object = loader.parse(buffer);
  } else if (ext === 'gltf' || ext === 'glb') {
    const loader = new GLTFLoader();
    object = await new Promise<THREE.Object3D>((resolve, reject) => {
      loader.parse(
        buffer,
        '',
        (gltf) => resolve(gltf.scene),
        (err) => reject(err)
      );
    });
  } else {
    throw new Error(`Unsupported 3D format: .${ext}`);
  }

  const metrics = measureObject(object, unitScale);
  const maxDim = Math.max(metrics.dimensionsMm.x, metrics.dimensionsMm.y, metrics.dimensionsMm.z);
  if (maxDim > 0 && maxDim < 5) {
    warnings.push('Model looks very small (<5mm). If exported in cm or inches, switch the unit selector.');
  }

  return {
    model: {
      fileName: file.name,
      fileSizeBytes: file.size,
      extension: ext.toUpperCase(),
      supportedForPreview: true,
      volumeCm3: metrics.volumeCm3,
      surfaceAreaCm2: metrics.surfaceAreaCm2,
      dimensionsMm: metrics.dimensionsMm,
      triangleCount: metrics.triangleCount,
      estimatedWeightSolidG: Math.round(metrics.volumeCm3 * 1.24 * 10) / 10,
      warnings,
    },
    object,
  };
}

/** Creates a cool procedural sample 3D robot wheel/bracket mesh for instant demo testing */
export function createSample3DModel(kind: 'bracket' | 'gear'): {
  model: Parsed3DModel;
  object: THREE.Object3D;
} {
  let geometry: THREE.BufferGeometry;
  let fileName: string;

  if (kind === 'gear') {
    const shape = new THREE.Shape();
    const teeth = 14;
    const innerR = 22;
    const outerR = 28;
    for (let i = 0; i < teeth * 2; i++) {
      const a1 = (i / (teeth * 2)) * Math.PI * 2;
      const a2 = ((i + 0.45) / (teeth * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? outerR : innerR;
      const x1 = Math.cos(a1) * r;
      const y1 = Math.sin(a1) * r;
      const x2 = Math.cos(a2) * r;
      const y2 = Math.sin(a2) * r;
      if (i === 0) shape.moveTo(x1, y1);
      else shape.lineTo(x1, y1);
      shape.lineTo(x2, y2);
    }
    shape.closePath();

    const hole = new THREE.Path();
    hole.absarc(0, 0, 8, 0, Math.PI * 2, true);
    shape.holes.push(hole);

    // 4 weight-reduction holes
    for (let h = 0; h < 4; h++) {
      const a = (h * Math.PI) / 2;
      const p = new THREE.Path();
      p.absarc(Math.cos(a) * 14.5, Math.sin(a) * 14.5, 3.2, 0, Math.PI * 2, true);
      shape.holes.push(p);
    }

    geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 10,
      bevelEnabled: true,
      bevelThickness: 0.8,
      bevelSize: 0.5,
      bevelSegments: 2,
    });
    fileName = 'botrix_ugv_spur_gear.stl';
  } else {
    const shape = new THREE.Shape();
    shape.moveTo(-35, -20);
    shape.lineTo(35, -20);
    shape.quadraticCurveTo(40, -20, 40, -15);
    shape.lineTo(40, 15);
    shape.quadraticCurveTo(40, 20, 35, 20);
    shape.lineTo(-35, 20);
    shape.quadraticCurveTo(-40, 20, -40, 15);
    shape.lineTo(-40, -15);
    shape.quadraticCurveTo(-40, -20, -35, -20);

    const centerHole = new THREE.Path();
    centerHole.absarc(0, 0, 10, 0, Math.PI * 2, true);
    shape.holes.push(centerHole);

    const corners: [number, number][] = [
      [-28, -10],
      [28, -10],
      [-28, 10],
      [28, 10],
    ];
    for (const [cx, cy] of corners) {
      const hole = new THREE.Path();
      hole.absarc(cx, cy, 3.2, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }

    geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 14,
      bevelEnabled: true,
      bevelThickness: 1,
      bevelSize: 0.8,
      bevelSegments: 2,
    });
    fileName = 'botrix_motor_mount_v2.stl';
  }

  geometry.rotateX(-Math.PI / 2);
  geometry.center();
  geometry.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0x00d4ff,
    metalness: 0.3,
    roughness: 0.32,
  });
  const mesh = new THREE.Mesh(geometry, mat);
  const metrics = measureObject(mesh, 1);

  return {
    model: {
      fileName,
      fileSizeBytes: 184320,
      extension: 'STL',
      supportedForPreview: true,
      volumeCm3: metrics.volumeCm3,
      surfaceAreaCm2: metrics.surfaceAreaCm2,
      dimensionsMm: metrics.dimensionsMm,
      triangleCount: metrics.triangleCount,
      estimatedWeightSolidG: Math.round(metrics.volumeCm3 * 1.24 * 10) / 10,
      warnings: [],
    },
    object: mesh,
  };
}
