import * as T from 'three';

export type XYZ = [number, number, number];
const origin: XYZ = [0, 0, 0];

export function group(parent: T.Group, position: XYZ, yaw = 0, scale = 1) {
  const child = new T.Group();
  child.position.set(...position);
  child.rotation.y = yaw;
  child.scale.setScalar(scale);
  parent.add(child);
  return child;
}

export function part(parent: T.Group, shape: T.BufferGeometry, material: T.Material,
                     position: XYZ = origin, scale: XYZ | number = 1, rotation: XYZ = origin) {
  const mesh = new T.Mesh(shape, material);
  mesh.position.set(...position);
  if (typeof scale === 'number') mesh.scale.setScalar(scale);
  else mesh.scale.set(...scale);
  mesh.rotation.set(...rotation);
  parent.add(mesh);
  return mesh;
}

export function surface(color: string, roughness = .72, metalness = 0, emission?: string) {
  return new T.MeshStandardMaterial({color, roughness, metalness, emissive: emission || 0});
}

export function unlit(color: string) {
  return new T.MeshBasicMaterial({color});
}

// A fine, anti-aliased course in world space stays the same thickness on the
// differently scaled instances, like a stack of deposited filament.
export function printFinish(material:T.MeshStandardMaterial, pitch=.038) {
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vPrintPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 printPoint=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        printPoint=instanceMatrix*printPoint;
      #endif
      vPrintPoint=(modelMatrix*printPoint).xyz;`);
    shader.fragmentShader='varying vec3 vPrintPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float layer=vPrintPoint.y/${pitch.toFixed(4)};
      float visibleLayer=1.-smoothstep(.13,.50,fwidth(layer));
      diffuseColor.rgb*=1.-.105*visibleLayer*(.5+.5*cos(layer*6.283));`);
  };
  material.customProgramCacheKey=()=>'filament-'+pitch;
  return material;
}

export function extrude(shape: T.Shape, depth: number, bevel = 0) {
  const geometry = new T.ExtrudeGeometry(shape, {
    depth, steps: 1, curveSegments: 24, bevelEnabled: bevel > 0,
    bevelSegments: 2, bevelThickness: bevel, bevelSize: bevel
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

// Radii and heights trace an actual printable shell. The ripples are geometry,
// so ridges catch different light as the camera passes them.
export function flutedProfile(profile: [number, number][], flutes: number, relief: number, twist = 0) {
  const segments = flutes * 4;
  const vertices: number[] = [], index: number[] = [];
  for (let row = 0; row < profile.length; row++) {
    const [radius, height] = profile[row];
    for (let i = 0; i < segments; i++) {
      const angle = i / segments * Math.PI * 2;
      const r = radius * (1 + relief * Math.cos(angle * flutes + height * twist));
      vertices.push(r * Math.cos(angle), height, r * Math.sin(angle));
      if (row + 1 < profile.length) {
        const a = row * segments + i, b = row * segments + (i + 1) % segments;
        index.push(a, a + segments, b, b, a + segments, b + segments);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export function starGeometry(points: number, inner: number, depth: number) {
  const star = new T.Shape();
  for (let i = 0; i < points * 2; i++) {
    const angle = Math.PI / 2 + i * Math.PI / points;
    const r = i % 2 ? inner : 1;
    if (!i) star.moveTo(0, 1);
    else star.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  star.closePath();
  return extrude(star, depth, .012);
}

// A soft radial decal can be a pool of lamplight, a contact shadow, or a halo.
export function lightPool(color: string, opacity: number, additive = true) {
  const size = 64, pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const r = Math.hypot((x + .5) / size * 2 - 1, (y + .5) / size * 2 - 1);
    const i = (y * size + x) * 4;
    pixels[i] = pixels[i+1] = pixels[i+2] = 255;
    pixels[i+3] = 255 * Math.pow(Math.max(0, 1-r*r), 3.3);
  }
  const map = new T.DataTexture(pixels, size, size);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return new T.MeshBasicMaterial({map, color, opacity, transparent: true, depthWrite: false,
    blending: additive ? T.AdditiveBlending : T.NormalBlending, toneMapped: false});
}

export function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Instance repeated mouldings, panes, needles and lamps by material. The
// little architectural details need only a few draw calls per material.
export function batchScenery(source: T.Group) {
  const result = new T.Group();
  const batches = new Map<T.BufferGeometry, Map<T.Material, T.Matrix4[]>>();
  source.updateMatrixWorld(true);
  source.traverse(node => {
    if (!(node instanceof T.Mesh)) return;
    const buckets = batches.get(node.geometry) || new Map<T.Material, T.Matrix4[]>();
    batches.set(node.geometry, buckets);
    const matrices = buckets.get(node.material) || [];
    matrices.push(node.matrixWorld);
    buckets.set(node.material, matrices);
  });
  for (const [geometry, buckets] of batches) {
    for (const [material, matrices] of buckets) {
      let mesh: T.Mesh;
      if (matrices.length === 1) {
        mesh = new T.Mesh(geometry, material);
        mesh.matrix.copy(matrices[0]);
        mesh.matrixAutoUpdate = false;
      } else {
        const instances = new T.InstancedMesh(geometry, material, matrices.length);
        matrices.forEach((matrix, i) => instances.setMatrixAt(i, matrix));
        instances.computeBoundingSphere();
        mesh = instances;
      }
      mesh.castShadow = mesh.receiveShadow = material instanceof T.MeshStandardMaterial && !material.transparent;
      result.add(mesh);
    }
  }
  return result;
}

export function disposeScenery(root: T.Group) {
  const geometries = new Set<T.BufferGeometry>(), materials = new Set<T.Material>();
  root.traverse(mesh => {
    if (!(mesh instanceof T.Mesh)) return;
    if (mesh instanceof T.InstancedMesh) mesh.dispose();
    geometries.add(mesh.geometry);
    materials.add(mesh.material);
  });
  geometries.forEach(geometry => geometry.dispose());
  materials.forEach(material => {
    if ('map' in material && material.map instanceof T.Texture) material.map.dispose();
    material.dispose();
  });
}
