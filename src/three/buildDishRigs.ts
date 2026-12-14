import * as THREE from 'three';
import type { RigKind } from '../data/dishes';

export interface LayerMetaItem {
  name: string;
  score: string;
  assembledY: number;
  explodedY: number;
  startT: number;
  endT: number;
}

export interface BuiltDishRig {
  rigGroup: THREE.Group;
  platterGroup: THREE.Group;
  floorShadow: THREE.Mesh;
  shadowMat: THREE.MeshBasicMaterial;
  layerGroups: THREE.Group[];
  layerMeta: LayerMetaItem[];
  pickableMeshes: THREE.Mesh[];
  wedgeMeshes: THREE.Object3D[];
  cheeseStrands: THREE.Mesh[];
  wedgeCenter: number;
  dispose: () => void;
}

function makeNoiseCanvas(
  size: number,
  painter: (ctx: CanvasRenderingContext2D, size: number) => void
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  painter(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeBumpCanvas(
  size: number,
  painter: (ctx: CanvasRenderingContext2D, size: number) => void
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  painter(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function scatterPos(i: number, total: number, maxR: number, jitter = 0.12) {
  const ga = Math.PI * (3 - Math.sqrt(5));
  const r = maxR * Math.sqrt((i + 0.5) / total);
  const a = i * ga;
  return {
    x: Math.cos(a) * r + (Math.random() - 0.5) * jitter,
    z: Math.sin(a) * r + (Math.random() - 0.5) * jitter,
    a,
  };
}

export function buildDishRig(kind: RigKind, maxAnisotropy = 4): BuiltDishRig {
  const rigGroup = new THREE.Group();
  const platterGroup = new THREE.Group();
  const layerGroups: THREE.Group[] = [];
  const pickableMeshes: THREE.Mesh[] = [];
  const wedgeMeshes: THREE.Object3D[] = [];
  const cheeseStrands: THREE.Mesh[] = [];

  const texturesToDispose: THREE.Texture[] = [];
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    t.anisotropy = maxAnisotropy;
    texturesToDispose.push(t);
    return t;
  };

  // Honed Dark Slate Platter Texture
  const slateTex = trackTex(
    makeNoiseCanvas(512, (ctx, s) => {
      ctx.fillStyle = '#1b1c20';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 5500; i++) {
        const v = 20 + Math.floor(Math.random() * 24);
        ctx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 5}, 0.25)`;
        ctx.fillRect(
          Math.random() * s,
          Math.random() * s,
          Math.random() * 6 + 1,
          Math.random() * 2 + 1
        );
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 18; i++) {
        ctx.beginPath();
        ctx.moveTo(0, Math.random() * s);
        ctx.bezierCurveTo(s * 0.3, Math.random() * s, s * 0.7, Math.random() * s, s, Math.random() * s);
        ctx.stroke();
      }
    })
  );

  // Grounded Honed Slate Turntable Platter
  const slateGeo = new THREE.CylinderGeometry(2.38, 2.44, 0.11, 72);
  const slateMat = new THREE.MeshStandardMaterial({
    map: slateTex,
    roughness: 0.72,
    metalness: 0.08,
  });
  const slatePlatter = new THREE.Mesh(slateGeo, slateMat);
  slatePlatter.position.y = -0.115;
  slatePlatter.receiveShadow = true;
  platterGroup.add(slatePlatter);

  const brassRingGeo = new THREE.TorusGeometry(2.42, 0.016, 12, 72);
  brassRingGeo.rotateX(Math.PI / 2);
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0x8f6b3e,
    roughness: 0.32,
    metalness: 0.85,
  });
  const brassRing = new THREE.Mesh(brassRingGeo, brassMat);
  brassRing.position.y = -0.15;
  platterGroup.add(brassRing);

  const shadowGeo = new THREE.CircleGeometry(2.75, 48);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x050506,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const floorShadow = new THREE.Mesh(shadowGeo, shadowMat);
  floorShadow.rotation.x = -Math.PI / 2;
  floorShadow.position.y = -0.175;
  platterGroup.add(floorShadow);
  rigGroup.add(platterGroup);

  const WEDGE_CENTER = 0.22;
  const WEDGE_ARC = Math.PI * 0.42;
  const WEDGE_START = WEDGE_CENTER - WEDGE_ARC / 2;
  const MAIN_START = WEDGE_CENTER + WEDGE_ARC / 2;
  const MAIN_ARC = Math.PI * 2 - WEDGE_ARC;

  function inWedge(angle: number) {
    const diff = ((angle - WEDGE_CENTER + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return Math.abs(diff) <= WEDGE_ARC / 2;
  }

  function registerLayer(group: THREE.Group, index: number) {
    group.userData.layerIndex = index;
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.userData.layerIndex = index;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        pickableMeshes.push(mesh);
      }
    });
    layerGroups[index] = group;
    rigGroup.add(group);
  }

  function assignWedgeTag(obj: THREE.Object3D, x: number, z: number) {
    const ang = Math.atan2(z, x);
    if (inWedge(ang)) {
      obj.userData.isWedge = true;
      obj.userData.basePos = obj.position.clone();
      wedgeMeshes.push(obj);
    }
  }

  let layerMeta: LayerMetaItem[] = [];

  if (kind === 'pizza') {
    layerMeta = [
      { name: 'Fresh Coriander & Green Chilli', score: 'Ingredient anatomy • no ratings', assembledY: 0.175, explodedY: 1.92, startT: 0.0, endT: 0.55 },
      { name: 'Chicken Tikka Pieces', score: 'Ingredient anatomy • no ratings', assembledY: 0.145, explodedY: 1.38, startT: 0.08, endT: 0.68 },
      { name: 'Onion & Capsicum', score: 'Ingredient anatomy • no ratings', assembledY: 0.125, explodedY: 0.86, startT: 0.14, endT: 0.76 },
      { name: 'Mozzarella Cheese', score: 'Ingredient anatomy • no ratings', assembledY: 0.112, explodedY: 0.36, startT: 0.2, endT: 0.82 },
      { name: 'Pizza Sauce', score: 'Ingredient anatomy • no ratings', assembledY: 0.088, explodedY: -0.18, startT: 0.26, endT: 0.88 },
      { name: 'Seasoned Pizza Base', score: 'Ingredient anatomy • no ratings', assembledY: 0.048, explodedY: -0.72, startT: 0.34, endT: 0.94 },
      { name: 'Golden Baked Crust', score: 'Ingredient anatomy • no ratings', assembledY: 0.0, explodedY: -1.26, startT: 0.4, endT: 1.0 },
    ];

    const doughTex = trackTex(
      makeNoiseCanvas(512, (ctx, s) => {
        const g = ctx.createRadialGradient(s / 2, s / 2, s * 0.06, s / 2, s / 2, s * 0.52);
        g.addColorStop(0, '#E3B26F');
        g.addColorStop(0.65, '#CE8E48');
        g.addColorStop(0.86, '#AA6224');
        g.addColorStop(1, '#6E360E');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 6500; i++) {
          ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,235,195,0.08)' : 'rgba(85,40,12,0.12)';
          ctx.beginPath();
          ctx.arc(Math.random() * s, Math.random() * s, Math.random() * 2.2 + 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let i = 0; i < 110; i++) {
          const ang = Math.random() * Math.PI * 2;
          const rad = s * (0.33 + Math.random() * 0.15);
          const x = s / 2 + Math.cos(ang) * rad;
          const y = s / 2 + Math.sin(ang) * rad;
          const r = 3 + Math.random() * 9.5;
          const cg = ctx.createRadialGradient(x, y, 0, x, y, r);
          cg.addColorStop(0, 'rgba(18, 10, 5, 0.88)');
          cg.addColorStop(0.55, 'rgba(54, 24, 8, 0.58)');
          cg.addColorStop(1, 'rgba(90, 42, 14, 0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      })
    );

    const doughBump = trackTex(
      makeBumpCanvas(512, (ctx, s) => {
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 7000; i++) {
          const v = Math.floor(82 + Math.random() * 96);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.beginPath();
          ctx.arc(Math.random() * s, Math.random() * s, Math.random() * 3 + 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      })
    );

    const crumbTex = trackTex(
      makeNoiseCanvas(512, (ctx, s) => {
        const g = ctx.createLinearGradient(0, 0, 0, s);
        g.addColorStop(0, '#9E541B');
        g.addColorStop(0.12, '#DFC498');
        g.addColorStop(0.86, '#E8D2AA');
        g.addColorStop(1, '#7D4014');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 420; i++) {
          const x = Math.random() * s;
          const y = s * 0.14 + Math.random() * s * 0.72;
          const rx = 2 + Math.random() * 11;
          const ry = 1.5 + Math.random() * 7;
          ctx.fillStyle = Math.random() > 0.3 ? 'rgba(72, 46, 20, 0.42)' : 'rgba(42, 24, 9, 0.55)';
          ctx.beginPath();
          ctx.ellipse(x, y, rx, ry, (Math.random() - 0.5) * 0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 242, 214, 0.25)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      })
    );

    const tomatoTex = trackTex(
      makeNoiseCanvas(512, (ctx, s) => {
        const g = ctx.createRadialGradient(s / 2, s / 2, 12, s / 2, s / 2, s * 0.5);
        g.addColorStop(0, '#C92416');
        g.addColorStop(0.7, '#A4170E');
        g.addColorStop(1, '#6E0C07');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 1800; i++) {
          const pick = Math.random();
          ctx.fillStyle =
            pick > 0.78
              ? 'rgba(245,105,65,0.28)'
              : pick > 0.22
                ? 'rgba(105,10,6,0.38)'
                : 'rgba(46,74,22,0.48)';
          ctx.beginPath();
          ctx.arc(Math.random() * s, Math.random() * s, Math.random() * 3.2 + 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
      })
    );

    const mozzTex = trackTex(
      makeNoiseCanvas(512, (ctx, s) => {
        ctx.fillStyle = '#F2DFBA';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 2800; i++) {
          ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,244,218,0.48)' : 'rgba(218,178,108,0.36)';
          ctx.beginPath();
          ctx.arc(Math.random() * s, Math.random() * s, Math.random() * 5 + 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let i = 0; i < 85; i++) {
          const x = Math.random() * s;
          const y = Math.random() * s;
          const r = 5 + Math.random() * 14;
          const bg = ctx.createRadialGradient(x, y, 0, x, y, r);
          bg.addColorStop(0, 'rgba(156, 76, 14, 0.80)');
          bg.addColorStop(0.6, 'rgba(214, 138, 42, 0.42)');
          bg.addColorStop(1, 'rgba(242, 223, 186, 0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      })
    );

    const pepTex = trackTex(
      makeNoiseCanvas(256, (ctx, s) => {
        const g = ctx.createRadialGradient(s / 2, s / 2, s * 0.08, s / 2, s / 2, s * 0.5);
        g.addColorStop(0, '#AC2218');
        g.addColorStop(0.74, '#7E140D');
        g.addColorStop(1, '#2D0704');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 360; i++) {
          ctx.fillStyle = Math.random() > 0.28 ? 'rgba(255, 208, 172, 0.52)' : 'rgba(62, 8, 5, 0.45)';
          ctx.beginPath();
          ctx.arc(Math.random() * s, Math.random() * s, Math.random() * 3.2 + 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      })
    );

    const basilTex = trackTex(
      makeNoiseCanvas(256, (ctx, s) => {
        const g = ctx.createLinearGradient(0, 0, 0, s);
        g.addColorStop(0, '#368E44');
        g.addColorStop(0.5, '#246B30');
        g.addColorStop(1, '#16451D');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = 'rgba(138, 212, 142, 0.38)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(s / 2, 0);
        ctx.lineTo(s / 2, s);
        ctx.stroke();
        ctx.lineWidth = 1.5;
        for (let y = 32; y < s - 24; y += 36) {
          ctx.beginPath();
          ctx.moveTo(s / 2, y);
          ctx.quadraticCurveTo(s * 0.72, y - 10, s * 0.88, y - 24);
          ctx.moveTo(s / 2, y);
          ctx.quadraticCurveTo(s * 0.28, y - 10, s * 0.12, y - 24);
          ctx.stroke();
        }
      })
    );

    // 01. Sweet Basil & Calabrian Chili Oil
    {
      const g = new THREE.Group();
      const leafShape = new THREE.Shape();
      leafShape.moveTo(0, -0.22);
      leafShape.bezierCurveTo(0.14, -0.12, 0.16, 0.08, 0, 0.24);
      leafShape.bezierCurveTo(-0.16, 0.08, -0.14, -0.12, 0, -0.22);
      const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
        depth: 0.008,
        bevelEnabled: true,
        bevelThickness: 0.003,
        bevelSize: 0.003,
        bevelSegments: 2,
        curveSegments: 14,
      });
      leafGeo.rotateX(Math.PI / 2);
      const lPos = leafGeo.attributes.position;
      for (let i = 0; i < lPos.count; i++) {
        const x = lPos.getX(i);
        const y = lPos.getY(i);
        const z = lPos.getZ(i);
        const cup = x * x * 1.4 - z * z * 0.45;
        lPos.setY(i, y + cup);
      }
      leafGeo.computeVertexNormals();
      const leafMat = new THREE.MeshPhysicalMaterial({
        map: basilTex,
        roughness: 0.34,
        clearcoat: 0.35,
        clearcoatRoughness: 0.25,
      });
      for (let i = 0; i < 12; i++) {
        const p = scatterPos(i, 12, 1.32, 0.15);
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        leaf.position.set(p.x, (Math.random() - 0.5) * 0.015, p.z);
        leaf.rotation.set(
          (Math.random() - 0.5) * 0.24,
          Math.random() * Math.PI * 2,
          (Math.random() - 0.5) * 0.24
        );
        leaf.scale.setScalar(0.85 + Math.random() * 0.35);
        g.add(leaf);
        assignWedgeTag(leaf, p.x, p.z);
      }
      const oilGeo = new THREE.SphereGeometry(0.036, 12, 8);
      oilGeo.scale(1.15, 0.35, 1.15);
      const oilMat = new THREE.MeshPhysicalMaterial({
        color: 0xe63900,
        roughness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        ior: 1.47,
      });
      for (let i = 0; i < 20; i++) {
        const p = scatterPos(i + 3, 22, 1.45, 0.18);
        const drop = new THREE.Mesh(oilGeo, oilMat);
        drop.position.set(p.x, -0.012, p.z);
        drop.scale.setScalar(0.65 + Math.random() * 0.75);
        g.add(drop);
        assignWedgeTag(drop, p.x, p.z);
      }
      registerLayer(g, 0);
    }

    // 02. Cup-and-Char Pepperoni & Prosciutto Ribbons
    {
      const g = new THREE.Group();
      const pepGeo = new THREE.CylinderGeometry(0.22, 0.195, 0.038, 28, 3);
      const pPos = pepGeo.attributes.position;
      for (let i = 0; i < pPos.count; i++) {
        const x = pPos.getX(i);
        const y = pPos.getY(i);
        const z = pPos.getZ(i);
        const r = Math.hypot(x, z);
        const ang = Math.atan2(z, x);
        const crinkle = r > 0.14 ? Math.sin(ang * 7) * 0.008 : 0;
        pPos.setY(i, y + r * r * 0.72 + crinkle);
      }
      pepGeo.computeVertexNormals();
      const pepMat = new THREE.MeshPhysicalMaterial({
        map: pepTex,
        roughness: 0.26,
        clearcoat: 0.65,
        clearcoatRoughness: 0.18,
      });
      const greaseGeo = new THREE.CircleGeometry(0.11, 18);
      greaseGeo.rotateX(-Math.PI / 2);
      const greaseMat = new THREE.MeshPhysicalMaterial({
        color: 0xd9480f,
        roughness: 0.04,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.78,
      });
      for (let i = 0; i < 15; i++) {
        const p = scatterPos(i, 15, 1.4, 0.1);
        const cupGroup = new THREE.Group();
        const pep = new THREE.Mesh(pepGeo, pepMat);
        const oilPool = new THREE.Mesh(greaseGeo, greaseMat);
        oilPool.position.y = 0.018;
        cupGroup.add(pep, oilPool);
        cupGroup.position.set(p.x, (Math.random() - 0.5) * 0.014, p.z);
        cupGroup.rotation.set(
          (Math.random() - 0.5) * 0.12,
          Math.random() * Math.PI * 2,
          (Math.random() - 0.5) * 0.12
        );
        g.add(cupGroup);
        assignWedgeTag(cupGroup, p.x, p.z);
      }
      const prosGeo = new THREE.PlaneGeometry(0.32, 0.14, 12, 3);
      prosGeo.rotateX(-Math.PI / 2);
      const prPos = prosGeo.attributes.position;
      for (let i = 0; i < prPos.count; i++) {
        const x = prPos.getX(i);
        const z = prPos.getZ(i);
        prPos.setY(i, Math.sin(x * 18) * 0.018 + Math.cos(z * 14) * 0.008);
      }
      prosGeo.computeVertexNormals();
      const prosMat = new THREE.MeshPhysicalMaterial({
        color: 0xb8433d,
        roughness: 0.42,
        clearcoat: 0.25,
        side: THREE.DoubleSide,
      });
      for (let i = 0; i < 7; i++) {
        const p = scatterPos(i + 2, 9, 1.28, 0.16);
        const ribbon = new THREE.Mesh(prosGeo, prosMat);
        ribbon.position.set(p.x, 0.012, p.z);
        ribbon.rotation.y = Math.random() * Math.PI;
        g.add(ribbon);
        assignWedgeTag(ribbon, p.x, p.z);
      }
      registerLayer(g, 1);
    }

    // 03. Cremini Mushrooms & Red Onion Petals
    {
      const g = new THREE.Group();
      const mushShape = new THREE.Shape();
      mushShape.moveTo(-0.15, 0.02);
      mushShape.bezierCurveTo(-0.16, 0.14, 0.16, 0.14, 0.15, 0.02);
      mushShape.lineTo(0.055, 0.0);
      mushShape.lineTo(0.042, -0.11);
      mushShape.quadraticCurveTo(0, -0.13, -0.042, -0.11);
      mushShape.lineTo(-0.055, 0.0);
      mushShape.closePath();
      const mushGeo = new THREE.ExtrudeGeometry(mushShape, {
        depth: 0.024,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.005,
        bevelSegments: 2,
        curveSegments: 12,
      });
      mushGeo.rotateX(Math.PI / 2);
      const mushMat = new THREE.MeshStandardMaterial({ color: 0x9c826b, roughness: 0.56 });
      for (let i = 0; i < 12; i++) {
        const p = scatterPos(i, 12, 1.42, 0.12);
        const m = new THREE.Mesh(mushGeo, mushMat);
        m.position.set(p.x, (Math.random() - 0.5) * 0.012, p.z);
        m.rotation.y = Math.random() * Math.PI * 2;
        m.scale.setScalar(0.85 + Math.random() * 0.3);
        g.add(m);
        assignWedgeTag(m, p.x, p.z);
      }
      const onionGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.028, 18, 1, true, 0, Math.PI * 0.85);
      const onionMat = new THREE.MeshPhysicalMaterial({
        color: 0x8c275b,
        roughness: 0.28,
        clearcoat: 0.45,
        side: THREE.DoubleSide,
      });
      for (let i = 0; i < 10; i++) {
        const p = scatterPos(i + 1, 11, 1.36, 0.14);
        const petal = new THREE.Mesh(onionGeo, onionMat);
        petal.position.set(p.x, 0.008, p.z);
        petal.scale.setScalar(0.75 + Math.random() * 0.4);
        petal.rotation.set(
          (Math.random() - 0.5) * 0.18,
          Math.random() * Math.PI * 2,
          (Math.random() - 0.5) * 0.18
        );
        g.add(petal);
        assignWedgeTag(petal, p.x, p.z);
      }
      registerLayer(g, 2);
    }

    // 04. Kalamata Olives & Bell Peppers
    {
      const g = new THREE.Group();
      const oliveGeo = new THREE.SphereGeometry(0.085, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
      oliveGeo.scale(1.28, 0.52, 0.88);
      const oliveMat = new THREE.MeshPhysicalMaterial({
        color: 0x1e131c,
        roughness: 0.16,
        clearcoat: 0.88,
        clearcoatRoughness: 0.1,
      });
      for (let i = 0; i < 13; i++) {
        const p = scatterPos(i, 13, 1.44, 0.14);
        const ol = new THREE.Mesh(oliveGeo, oliveMat);
        ol.position.set(p.x, -0.004, p.z);
        ol.rotation.set(
          (Math.random() - 0.5) * 0.2,
          Math.random() * Math.PI * 2,
          (Math.random() - 0.5) * 0.2
        );
        g.add(ol);
        assignWedgeTag(ol, p.x, p.z);
      }
      const stripGeo = new THREE.PlaneGeometry(0.3, 0.068, 10, 2);
      stripGeo.rotateX(-Math.PI / 2);
      const sPos = stripGeo.attributes.position;
      for (let i = 0; i < sPos.count; i++) {
        const x = sPos.getX(i);
        sPos.setY(i, Math.cos(x * 8) * 0.014);
      }
      stripGeo.computeVertexNormals();
      const yellowMat = new THREE.MeshPhysicalMaterial({
        color: 0xe8a825,
        roughness: 0.3,
        clearcoat: 0.35,
        side: THREE.DoubleSide,
      });
      const redMat = new THREE.MeshPhysicalMaterial({
        color: 0xd43520,
        roughness: 0.3,
        clearcoat: 0.35,
        side: THREE.DoubleSide,
      });
      for (let i = 0; i < 10; i++) {
        const p = scatterPos(i + 3, 12, 1.38, 0.14);
        const strip = new THREE.Mesh(stripGeo, i % 2 === 0 ? yellowMat : redMat);
        strip.position.set(p.x, 0.008, p.z);
        strip.rotation.y = Math.random() * Math.PI;
        g.add(strip);
        assignWedgeTag(strip, p.x, p.z);
      }
      registerLayer(g, 3);
    }

    // 05. Fior di Latte Mozzarella + Cheese Strands
    {
      const g = new THREE.Group();
      const cheeseMat = new THREE.MeshPhysicalMaterial({
        map: mozzTex,
        roughness: 0.24,
        clearcoat: 0.65,
        clearcoatRoughness: 0.22,
      });
      const makeOrganicCheeseDisc = (thetaStart: number, thetaLen: number) => {
        const geo = new THREE.CylinderGeometry(1.66, 1.66, 0.05, 56, 1, false, thetaStart, thetaLen);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);
          const z = pos.getZ(i);
          const r = Math.hypot(x, z);
          if (r > 1.45) {
            const a = Math.atan2(z, x);
            const wave = 1 + 0.032 * Math.sin(a * 9) + 0.02 * Math.cos(a * 15);
            pos.setXYZ(i, x * wave, y + Math.sin(x * 3) * Math.cos(z * 3) * 0.008, z * wave);
          }
        }
        geo.computeVertexNormals();
        return new THREE.Mesh(geo, cheeseMat);
      };
      const mainCheese = makeOrganicCheeseDisc(MAIN_START, MAIN_ARC);
      const wedgeCheese = makeOrganicCheeseDisc(WEDGE_START, WEDGE_ARC);
      wedgeCheese.userData.isWedge = true;
      wedgeCheese.userData.basePos = wedgeCheese.position.clone();
      wedgeMeshes.push(wedgeCheese);
      g.add(mainCheese, wedgeCheese);

      const strandMat = new THREE.MeshPhysicalMaterial({
        color: 0xfff5dc,
        roughness: 0.22,
        clearcoat: 0.7,
      });
      for (let i = 0; i < 10; i++) {
        const angle = i < 5 ? WEDGE_START + 0.02 : MAIN_START - 0.02;
        const r = 0.45 + (i % 5) * 0.26;
        const strandGeo = new THREE.CylinderGeometry(0.012, 0.008, 1, 8);
        const strand = new THREE.Mesh(strandGeo, strandMat);
        strand.position.set(Math.cos(angle) * r, -0.02, Math.sin(angle) * r);
        strand.userData.baseX = strand.position.x;
        strand.userData.baseZ = strand.position.z;
        strand.visible = false;
        cheeseStrands.push(strand);
        g.add(strand);
      }
      registerLayer(g, 4);
    }

    // 06. San Marzano Tomato Sauce
    {
      const g = new THREE.Group();
      const sauceMat = new THREE.MeshPhysicalMaterial({
        map: tomatoTex,
        roughness: 0.14,
        clearcoat: 0.92,
        clearcoatRoughness: 0.1,
      });
      const mainSauce = new THREE.Mesh(
        new THREE.CylinderGeometry(1.73, 1.73, 0.042, 56, 1, false, MAIN_START, MAIN_ARC),
        sauceMat
      );
      const wedgeSauce = new THREE.Mesh(
        new THREE.CylinderGeometry(1.73, 1.73, 0.042, 24, 1, false, WEDGE_START, WEDGE_ARC),
        sauceMat
      );
      wedgeSauce.userData.isWedge = true;
      wedgeSauce.userData.basePos = wedgeSauce.position.clone();
      wedgeMeshes.push(wedgeSauce);
      g.add(mainSauce, wedgeSauce);
      registerLayer(g, 5);
    }

    // 07. Wood-Fired Sourdough Crust
    {
      const g = new THREE.Group();
      const crustMat = new THREE.MeshStandardMaterial({
        map: doughTex,
        bumpMap: doughBump,
        bumpScale: 0.045,
        roughness: 0.64,
        metalness: 0.02,
      });
      const crumbMat = new THREE.MeshStandardMaterial({
        map: crumbTex,
        bumpMap: doughBump,
        bumpScale: 0.05,
        roughness: 0.78,
        side: THREE.DoubleSide,
      });
      const makeCrustSection = (thetaStart: number, thetaLen: number, isWedge: boolean) => {
        const secGroup = new THREE.Group();
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(1.92, 1.88, 0.085, 52, 1, false, thetaStart, thetaLen),
          crustMat
        );
        base.position.y = -0.015;
        secGroup.add(base);

        const rimGeo = new THREE.TorusGeometry(1.88, 0.17, 22, 56, thetaLen);
        rimGeo.rotateX(-Math.PI / 2);
        rimGeo.rotateY(thetaStart - Math.PI / 2);
        const pos = rimGeo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);
          const z = pos.getZ(i);
          const a = Math.atan2(z, x);
          const blister = 1 + 0.048 * Math.sin(a * 11) + 0.026 * Math.cos(a * 19);
          pos.setXYZ(i, x * blister, y * (0.86 + 0.24 * Math.sin(a * 7)), z * blister);
        }
        rimGeo.computeVertexNormals();
        const rim = new THREE.Mesh(rimGeo, crustMat);
        rim.position.y = 0.035;
        secGroup.add(rim);

        const cutGeo = new THREE.PlaneGeometry(1.92, 0.082);
        const rimCapGeo = new THREE.CircleGeometry(0.165, 18);
        [thetaStart, thetaStart + thetaLen].forEach((ang) => {
          const cutFace = new THREE.Mesh(cutGeo, crumbMat);
          cutFace.position.set(Math.sin(ang) * 0.96, -0.015, Math.cos(ang) * 0.96);
          cutFace.rotation.y = ang + Math.PI / 2;
          secGroup.add(cutFace);

          const rimCap = new THREE.Mesh(rimCapGeo, crumbMat);
          rimCap.position.set(Math.sin(ang) * 1.88, 0.035, Math.cos(ang) * 1.88);
          rimCap.rotation.y = ang + Math.PI / 2;
          secGroup.add(rimCap);
        });

        if (isWedge) {
          secGroup.userData.isWedge = true;
          secGroup.userData.basePos = secGroup.position.clone();
          wedgeMeshes.push(secGroup);
        }
        return secGroup;
      };
      const mainCrust = makeCrustSection(MAIN_START, MAIN_ARC, false);
      const wedgeCrust = makeCrustSection(WEDGE_START, WEDGE_ARC, true);
      g.add(mainCrust, wedgeCrust);
      registerLayer(g, 6);
    }
  } else if (kind === 'burger') {
    layerMeta = [
      { name: 'Toasted Milk Brioche Crown', score: '96% Glaze & Crumb • n = 24', assembledY: 0.72, explodedY: 1.75, startT: 0.0, endT: 0.6 },
      { name: 'Smoked Shallot & Dill Pickles', score: '95% Acid Balance • n = 24', assembledY: 0.56, explodedY: 1.1, startT: 0.12, endT: 0.72 },
      { name: '24-Month Aged Cheddar', score: '97% Emulsion Melt • n = 24', assembledY: 0.42, explodedY: 0.48, startT: 0.22, endT: 0.82 },
      { name: '45-Day Dry-Aged Wagyu Patties', score: '98% Lace Sear • n = 24', assembledY: 0.24, explodedY: -0.18, startT: 0.32, endT: 0.92 },
      { name: 'Black Garlic Aioli & Brioche Heel', score: '94% Base Crisp • n = 24', assembledY: 0.06, explodedY: -0.82, startT: 0.42, endT: 1.0 },
    ];

    const bunTex = trackTex(
      makeNoiseCanvas(512, (ctx, s) => {
        const g = ctx.createRadialGradient(s / 2, s / 2, 10, s / 2, s / 2, s * 0.5);
        g.addColorStop(0, '#c8732a');
        g.addColorStop(0.7, '#9e5218');
        g.addColorStop(1, '#66300c');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 160; i++) {
          ctx.fillStyle = 'rgba(255, 240, 200, 0.72)';
          ctx.beginPath();
          ctx.ellipse(
            Math.random() * s,
            Math.random() * s,
            2.8,
            1.4,
            Math.random() * Math.PI,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      })
    );

    const pattyTex = trackTex(
      makeNoiseCanvas(512, (ctx, s) => {
        ctx.fillStyle = '#3b2117';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 4000; i++) {
          ctx.fillStyle = Math.random() > 0.4 ? 'rgba(24, 12, 8, 0.5)' : 'rgba(130, 62, 34, 0.26)';
          ctx.beginPath();
          ctx.arc(Math.random() * s, Math.random() * s, Math.random() * 4 + 1, 0, Math.PI * 2);
          ctx.fill();
        }
      })
    );

    // 01. Brioche Crown
    {
      const g = new THREE.Group();
      const crownGeo = new THREE.SphereGeometry(1.36, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.52);
      crownGeo.scale(1, 0.44, 1);
      const crownMat = new THREE.MeshPhysicalMaterial({
        map: bunTex,
        roughness: 0.38,
        clearcoat: 0.28,
        clearcoatRoughness: 0.35,
      });
      g.add(new THREE.Mesh(crownGeo, crownMat));
      registerLayer(g, 0);
    }

    // 02. Pickles & Shallot Jam
    {
      const g = new THREE.Group();
      const pickleGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.055, 24);
      const pickleMat = new THREE.MeshPhysicalMaterial({
        color: 0x456b2e,
        roughness: 0.28,
        clearcoat: 0.45,
      });
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const p = new THREE.Mesh(pickleGeo, pickleMat);
        p.position.set(Math.cos(ang) * 0.62, 0, Math.sin(ang) * 0.62);
        g.add(p);
      }
      const jamGeo = new THREE.CylinderGeometry(0.95, 1.02, 0.045, 36);
      const jamMat = new THREE.MeshPhysicalMaterial({
        color: 0x5c1d28,
        roughness: 0.2,
        clearcoat: 0.7,
      });
      const jam = new THREE.Mesh(jamGeo, jamMat);
      jam.position.y = -0.025;
      g.add(jam);
      registerLayer(g, 1);
    }

    // 03. Aged Cheddar
    {
      const g = new THREE.Group();
      const cheddarGeo = new THREE.BoxGeometry(2.15, 0.045, 2.15, 16, 1, 16);
      const cPos = cheddarGeo.attributes.position;
      for (let i = 0; i < cPos.count; i++) {
        const x = cPos.getX(i);
        const z = cPos.getZ(i);
        const y = cPos.getY(i);
        const edge = Math.max(Math.abs(x), Math.abs(z));
        if (edge > 0.85) {
          cPos.setY(i, y - (edge - 0.85) * 0.48);
        }
      }
      cheddarGeo.computeVertexNormals();
      const cheddarMat = new THREE.MeshPhysicalMaterial({
        color: 0xf4a226,
        roughness: 0.22,
        clearcoat: 0.55,
      });
      const slice1 = new THREE.Mesh(cheddarGeo, cheddarMat);
      slice1.rotation.y = 0.28;
      const slice2 = new THREE.Mesh(cheddarGeo, cheddarMat);
      slice2.rotation.y = 1.06;
      slice2.position.y = -0.04;
      g.add(slice1, slice2);
      registerLayer(g, 2);
    }

    // 04. Double Wagyu Smash Patties
    {
      const g = new THREE.Group();
      const makePatty = (yOff: number, rot: number) => {
        const geo = new THREE.CylinderGeometry(1.42, 1.46, 0.14, 48, 2);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const z = pos.getZ(i);
          const r = Math.hypot(x, z);
          if (r > 1.2) {
            const a = Math.atan2(z, x);
            const lace = 1 + 0.06 * Math.sin(a * 13) + 0.04 * Math.cos(a * 21);
            pos.setX(i, x * lace);
            pos.setZ(i, z * lace);
          }
        }
        geo.computeVertexNormals();
        const mat = new THREE.MeshStandardMaterial({
          map: pattyTex,
          roughness: 0.62,
          metalness: 0.04,
        });
        const m = new THREE.Mesh(geo, mat);
        m.position.y = yOff;
        m.rotation.y = rot;
        return m;
      };
      g.add(makePatty(0.08, 0.2), makePatty(-0.08, 1.1));
      registerLayer(g, 3);
    }

    // 05. Aioli & Brioche Heel
    {
      const g = new THREE.Group();
      const aioliGeo = new THREE.CylinderGeometry(1.22, 1.22, 0.04, 36);
      const aioliMat = new THREE.MeshPhysicalMaterial({
        color: 0xd9c9aa,
        roughness: 0.25,
        clearcoat: 0.4,
      });
      const aioli = new THREE.Mesh(aioliGeo, aioliMat);
      aioli.position.y = 0.09;
      const heelGeo = new THREE.CylinderGeometry(1.36, 1.28, 0.22, 48);
      const heelMat = new THREE.MeshStandardMaterial({
        color: 0xb67236,
        roughness: 0.68,
      });
      const heel = new THREE.Mesh(heelGeo, heelMat);
      heel.position.y = -0.02;
      g.add(aioli, heel);
      registerLayer(g, 4);
    }
  } else {
    // Smoked Bone Marrow Ramen
    layerMeta = [
      { name: 'Charred Negi, Nori & Black Garlic Oil', score: '94% Aromatic Cap • n = 14', assembledY: 0.56, explodedY: 1.72, startT: 0.0, endT: 0.6 },
      { name: 'Torched Chashu & Jammy Ajitama', score: '93% Yolk Viscosity • n = 14', assembledY: 0.44, explodedY: 1.08, startT: 0.12, endT: 0.72 },
      { name: 'Applewood-Smoked Bone Marrow', score: '95% Emulsion Melt • n = 14', assembledY: 0.34, explodedY: 0.44, startT: 0.22, endT: 0.82 },
      { name: '36% Hydration Kansui Noodles', score: '96% Snap & Pull • n = 14', assembledY: 0.22, explodedY: -0.18, startT: 0.32, endT: 0.92 },
      { name: '18-Hour Tonkotsu & Ceramic Bowl', score: '91% Temp 188°F • n = 14', assembledY: 0.08, explodedY: -0.84, startT: 0.42, endT: 1.0 },
    ];

    // 01. Scallions, Nori & Mayu Drops
    {
      const g = new THREE.Group();
      const noriGeo = new THREE.BoxGeometry(0.75, 0.012, 0.92);
      const noriMat = new THREE.MeshStandardMaterial({ color: 0x16241a, roughness: 0.75 });
      const nori = new THREE.Mesh(noriGeo, noriMat);
      nori.position.set(-0.95, 0.24, -0.55);
      nori.rotation.set(0.9, 0.35, -0.2);
      g.add(nori);

      const negiGeo = new THREE.TorusGeometry(0.055, 0.018, 8, 16);
      negiGeo.rotateX(Math.PI / 2);
      const negiMat = new THREE.MeshStandardMaterial({ color: 0x4ca65a, roughness: 0.45 });
      for (let i = 0; i < 16; i++) {
        const p = scatterPos(i, 16, 0.62, 0.12);
        const ring = new THREE.Mesh(negiGeo, negiMat);
        ring.position.set(p.x, 0.02, p.z);
        ring.rotation.set((Math.random() - 0.5) * 0.4, Math.random() * Math.PI, 0);
        g.add(ring);
      }
      registerLayer(g, 0);
    }

    // 02. Chashu & Ajitama Egg Halves
    {
      const g = new THREE.Group();
      const chashuGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.075, 24);
      const chashuMat = new THREE.MeshPhysicalMaterial({
        color: 0x7c3e26,
        roughness: 0.34,
        clearcoat: 0.45,
      });
      for (let i = 0; i < 2; i++) {
        const slice = new THREE.Mesh(chashuGeo, chashuMat);
        slice.position.set(-0.5 + i * 0.45, 0.02, 0.45);
        slice.rotation.x = 0.16;
        g.add(slice);
      }
      const whiteGeo = new THREE.SphereGeometry(0.24, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55);
      whiteGeo.scale(1, 0.7, 1.3);
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xdcc4a4, roughness: 0.4 });
      const yolkGeo = new THREE.SphereGeometry(0.12, 20, 16);
      const yolkMat = new THREE.MeshPhysicalMaterial({
        color: 0xe87b16,
        roughness: 0.12,
        clearcoat: 0.8,
      });
      for (let i = 0; i < 2; i++) {
        const egg = new THREE.Group();
        egg.add(new THREE.Mesh(whiteGeo, whiteMat));
        const yolk = new THREE.Mesh(yolkGeo, yolkMat);
        yolk.position.y = 0.06;
        yolk.scale.y = 0.6;
        egg.add(yolk);
        egg.position.set(0.58, 0.02, -0.35 + i * 0.45);
        egg.rotation.z = -0.25;
        g.add(egg);
      }
      registerLayer(g, 1);
    }

    // 03. Smoked Marrow Canoe
    {
      const g = new THREE.Group();
      const boneGeo = new THREE.CylinderGeometry(0.28, 0.26, 1.18, 24, 1, false, 0, Math.PI);
      boneGeo.rotateZ(Math.PI / 2);
      const boneMat = new THREE.MeshStandardMaterial({ color: 0xd8cdb8, roughness: 0.55 });
      const bone = new THREE.Mesh(boneGeo, boneMat);
      const marrowGeo = new THREE.CylinderGeometry(0.21, 0.2, 1.08, 20);
      marrowGeo.rotateZ(Math.PI / 2);
      marrowGeo.scale(1, 0.45, 1);
      const marrowMat = new THREE.MeshPhysicalMaterial({
        color: 0xe3b868,
        roughness: 0.16,
        clearcoat: 0.78,
      });
      const marrow = new THREE.Mesh(marrowGeo, marrowMat);
      marrow.position.y = 0.05;
      g.add(bone, marrow);
      g.rotation.y = 0.45;
      registerLayer(g, 2);
    }

    // 04. Kansui Wave Noodles
    {
      const g = new THREE.Group();
      const noodleMat = new THREE.MeshPhysicalMaterial({
        color: 0xedd38c,
        roughness: 0.35,
        clearcoat: 0.25,
      });
      for (let i = 0; i < 14; i++) {
        const r = 0.25 + (i % 5) * 0.22;
        const noodleGeo = new THREE.TorusGeometry(r, 0.032, 10, 36);
        noodleGeo.rotateX(Math.PI / 2 + (Math.random() - 0.5) * 0.15);
        const strand = new THREE.Mesh(noodleGeo, noodleMat);
        strand.position.y = -0.04 + (i % 3) * 0.04;
        g.add(strand);
      }
      registerLayer(g, 3);
    }

    // 05. Tonkotsu Broth & Matte Ceramic Bowl
    {
      const g = new THREE.Group();
      const bowlPoints = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.86, 0.0),
        new THREE.Vector2(1.42, 0.35),
        new THREE.Vector2(1.68, 0.85),
        new THREE.Vector2(1.58, 0.88),
        new THREE.Vector2(1.32, 0.38),
        new THREE.Vector2(0.78, 0.08),
        new THREE.Vector2(0.0, 0.08),
      ];
      const bowlGeo = new THREE.LatheGeometry(bowlPoints, 64);
      const bowlMat = new THREE.MeshStandardMaterial({
        color: 0x1e1e22,
        roughness: 0.58,
        metalness: 0.12,
      });
      const bowl = new THREE.Mesh(bowlGeo, bowlMat);
      bowl.position.y = -0.15;
      const brothGeo = new THREE.CylinderGeometry(1.48, 1.34, 0.22, 48);
      const brothMat = new THREE.MeshPhysicalMaterial({
        color: 0xc28a46,
        roughness: 0.08,
        clearcoat: 0.92,
      });
      const broth = new THREE.Mesh(brothGeo, brothMat);
      broth.position.y = 0.42;
      g.add(bowl, broth);
      registerLayer(g, 4);
    }
  }

  const dispose = () => {
    rigGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
    texturesToDispose.forEach((t) => t.dispose());
  };

  return {
    rigGroup,
    platterGroup,
    floorShadow,
    shadowMat,
    layerGroups,
    layerMeta,
    pickableMeshes,
    wedgeMeshes,
    cheeseStrands,
    wedgeCenter: WEDGE_CENTER,
    dispose,
  };
}
