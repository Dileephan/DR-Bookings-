import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Compass,
  Eye,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { formatINR } from '../services/api';

// Compute physical auditorium 3D coordinates directly from the exact selected screen's custom rows.
// `rowsConfig` arrives in 2D top-to-bottom order (back row first, front screen-facing row last).
function computeSeatLayout(rowsConfig) {
  if (!Array.isArray(rowsConfig) || rowsConfig.length === 0) return { seats: [], risers: [] };

  const orderedFromFront = [...rowsConfig].reverse();
  const seats = [];
  const risers = [];

  const screenZ = -12.5;
  const firstRowZ = -6.2;
  const rowPitchZ = 1.68;
  const riserStepY = 0.32;

  orderedFromFront.forEach((rowDef, rowIndex) => {
    const rowLabel = String(rowDef.rowLabel || rowDef.row || String.fromCharCode(65 + rowIndex));
    const count = Math.max(1, Number(rowDef.seatCount || rowDef.count || 12));
    const category = String(rowDef.category || 'Regular');
    const isRecliner = category.toLowerCase() === 'recliner';
    const seatSpacingX = isRecliner ? 1.18 : 0.92;
    const aisleAfter = Number.isFinite(Number(rowDef.aisleAfter))
      ? Number(rowDef.aisleAfter)
      : Math.floor(count / 2);
    const hasAisle = aisleAfter > 0 && aisleAfter < count;
    const aisleGap = hasAisle ? 1.05 : 0;

    const totalSpan = (count - 1) * seatSpacingX + aisleGap;
    const z = firstRowZ + rowIndex * rowPitchZ;
    const riserY = rowIndex * riserStepY;

    risers.push({ rowLabel, rowIndex, y: riserY, z, hasAisle, aisleX: hasAisle ? -totalSpan / 2 + (aisleAfter - 0.5) * seatSpacingX + aisleGap / 2 : 0 });

    for (let idx = 0; idx < count; idx += 1) {
      const num = idx + 1;
      const offsetAfterAisle = hasAisle && num > aisleAfter ? aisleGap : 0;
      const x = -totalSpan / 2 + idx * seatSpacingX + offsetAfterAisle;
      seats.push({
        id: `${rowLabel}${num}`,
        row: rowLabel,
        rowNumber: rowIndex + 1, // 1 = Front Row closest to screen
        totalRows: orderedFromFront.length,
        num,
        count,
        category,
        price: Number(rowDef.price || 160),
        x,
        y: riserY,
        z,
        eyeY: riserY + 1.24,
        screenZ,
      });
    }
  });

  return { seats, risers };
}

function describePerspective(seat) {
  if (!seat) {
    return {
      direction: 'Centre Straight-On',
      perspective: 'Balanced Sweet Spot',
      distanceLabel: 'Mid Auditorium',
    };
  }

  const ratio = (seat.num - 1) / Math.max(1, seat.count - 1);
  let direction = 'Centre Straight-On';
  if (ratio < 0.34) {
    direction = 'Left Wing · Angled Right';
  } else if (ratio > 0.66) {
    direction = 'Right Wing · Angled Left';
  }

  const rowRatio = seat.rowNumber / Math.max(1, seat.totalRows);
  let perspective = 'Balanced Eye-Level Sweet Spot';
  let distanceLabel = 'Balanced Cinema Sightline';
  if (rowRatio <= 0.25) {
    perspective = 'Front Row · Expansive Upward Angle';
    distanceLabel = 'Close Immersion (Front Tier)';
  } else if (rowRatio <= 0.65) {
    perspective = 'Balanced Eye-Level Sweet Spot';
    distanceLabel = 'Optimal Mid-Tier Distance';
  } else if (rowRatio < 0.9) {
    perspective = 'Elevated Wide Auditorium Angle';
    distanceLabel = 'Full-Width Screen Framing';
  } else {
    perspective = 'Elevated Back-Tier Panorama';
    distanceLabel = 'Back Row Elevated View';
  }

  return { direction, perspective, distanceLabel };
}

function createScreenCanvasTexture(movie, showInfo) {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 1280, 540);
  grad.addColorStop(0, '#09090f');
  grad.addColorStop(0.5, '#1b0b12');
  grad.addColorStop(1, '#080b14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 540);

  const glow = ctx.createRadialGradient(640, 260, 40, 640, 260, 520);
  glow.addColorStop(0, 'rgba(229, 9, 20, 0.35)');
  glow.addColorStop(0.55, 'rgba(229, 9, 20, 0.08)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1280, 540);

  ctx.fillStyle = '#030305';
  ctx.fillRect(0, 0, 1280, 42);
  ctx.fillRect(0, 498, 1280, 42);

  ctx.fillStyle = '#E50914';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DR BOOKINGS · DOLBY ATMOS 4K LASER PREVIEW', 640, 118);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 64px sans-serif';
  const titleText = (movie?.title || 'FEATURE PRESENTATION').toUpperCase();
  ctx.fillText(titleText.slice(0, 28), 640, 240);

  ctx.fillStyle = '#E4E4E7';
  ctx.font = '600 26px sans-serif';
  const metaLine = `${movie?.language || 'Tamil'}  ·  ${showInfo?.slot?.format || '4K 2D'}  ·  ${
    showInfo?.theatre?.name || 'Auditorium 1'
  }`;
  ctx.fillText(metaLine.slice(0, 62), 640, 312);

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(110, 150, 1060, 225);

  ctx.fillStyle = '#A1A1AA';
  ctx.font = '500 20px monospace';
  ctx.fillText(
    `${showInfo?.date?.date || ''}  ·  ${showInfo?.slot?.time || ''} IST · ${
      showInfo?.screenName || 'Screen 1'
    }`,
    640,
    435
  );

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export default function CinemaSeat3DView({
  isOpen,
  onClose,
  rows,
  selectedSeats,
  bookedSet,
  unavailableSet,
  onToggleSeat,
  showInfo,
  getSeatPrice,
}) {
  const mountRef = useRef(null);
  const [activeSeatId, setActiveSeatId] = useState('');
  const [zoomFov, setZoomFov] = useState(56);
  const [webglFailed, setWebglFailed] = useState(false);

  const { seats: seatLayout, risers: riserLayout } = useMemo(
    () => computeSeatLayout(rows),
    [rows]
  );

  // Pick recommended middle available seat dynamically if nothing is selected yet
  const recommendedSeatId = useMemo(() => {
    if (seatLayout.length === 0) return '';
    const midIndex = Math.floor(seatLayout.length / 2);
    const available =
      seatLayout.find(
        (s, i) => i >= midIndex && !bookedSet.has(s.id) && !unavailableSet.has(s.id)
      ) ||
      seatLayout.find((s) => !bookedSet.has(s.id) && !unavailableSet.has(s.id)) ||
      seatLayout[midIndex];
    return available?.id || seatLayout[0].id;
  }, [seatLayout, bookedSet, unavailableSet]);

  // Keep active camera seat synced with user selection
  useEffect(() => {
    if (!isOpen) return;
    if (selectedSeats.length > 0) {
      setActiveSeatId((prev) => {
        if (prev && selectedSeats.some((s) => s.id === prev)) return prev;
        return selectedSeats[selectedSeats.length - 1].id;
      });
    } else {
      setActiveSeatId((prev) => {
        if (prev && seatLayout.some((s) => s.id === prev)) return prev;
        return recommendedSeatId;
      });
    }
  }, [isOpen, selectedSeats, seatLayout, recommendedSeatId]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const activeSeat = useMemo(
    () =>
      seatLayout.find((s) => s.id === activeSeatId) ||
      seatLayout.find((s) => s.id === recommendedSeatId) ||
      seatLayout[0],
    [seatLayout, activeSeatId, recommendedSeatId]
  );

  const perspectiveInfo = useMemo(() => describePerspective(activeSeat), [activeSeat]);

  const activeSeatRef = useRef(activeSeat);
  activeSeatRef.current = activeSeat;
  const zoomFovRef = useRef(zoomFov);
  zoomFovRef.current = zoomFov;
  const selectedIdsRef = useRef(new Set());
  selectedIdsRef.current = new Set(selectedSeats.map((s) => s.id));
  const bookedSetRef = useRef(bookedSet);
  bookedSetRef.current = bookedSet;
  const unavailableSetRef = useRef(unavailableSet);
  unavailableSetRef.current = unavailableSet;
  const onToggleSeatRef = useRef(onToggleSeat);
  onToggleSeatRef.current = onToggleSeat;

  const sceneApiRef = useRef({
    refreshMaterials: () => {},
    snapToSeat: () => {},
    requestRender: () => {},
  });

  useEffect(() => {
    sceneApiRef.current.refreshMaterials();
    sceneApiRef.current.requestRender();
  }, [selectedSeats, bookedSet, unavailableSet, activeSeatId]);

  useEffect(() => {
    sceneApiRef.current.snapToSeat(false);
    sceneApiRef.current.requestRender();
  }, [activeSeatId, zoomFov]);

  useEffect(() => {
    if (!isOpen || !mountRef.current || seatLayout.length === 0) return undefined;
    const container = mountRef.current;

    const probeCanvas = document.createElement('canvas');
    const gl =
      probeCanvas.getContext('webgl2') ||
      probeCanvas.getContext('webgl') ||
      probeCanvas.getContext('experimental-webgl');
    if (!gl) {
      setWebglFailed(true);
      return undefined;
    }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return undefined;
    }

    setWebglFailed(false);
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxRiserZ = riserLayout.length > 0 ? riserLayout[riserLayout.length - 1].z : 6;
    const maxSeatX = Math.max(10, ...seatLayout.map((s) => Math.abs(s.x) + 2.2));
    const roomBackZ = Math.max(11.5, maxRiserZ + 5.5);
    const roomDepth = roomBackZ + 14.5;
    const roomCenterZ = (roomBackZ - 14.5) / 2;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#07070b');
    scene.fog = new THREE.Fog('#07070b', 20, Math.max(38, roomDepth + 8));

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(zoomFovRef.current, width / height, 0.1, 90);

    const hemi = new THREE.HemisphereLight(0xfef2f2, 0x18181b, 0.56);
    scene.add(hemi);

    const screenBounce = new THREE.PointLight(0xff4d5a, 3.0, 28, 1.4);
    screenBounce.position.set(0, 3.8, -10.4);
    scene.add(screenBounce);

    const ceilingLightFront = new THREE.PointLight(0xffedd5, 1.5, 24, 1.8);
    ceilingLightFront.position.set(0, 7.6, -2);
    scene.add(ceilingLightFront);

    const ceilingLightBack = new THREE.PointLight(0xfed7aa, 1.4, 24, 1.8);
    ceilingLightBack.position.set(0, 8.6, maxRiserZ);
    scene.add(ceilingLightBack);

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x131318,
      roughness: 0.9,
      metalness: 0.08,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x22222b,
      roughness: 0.6,
      metalness: 0.3,
    });
    const carpetMat = new THREE.MeshStandardMaterial({
      color: 0x191216,
      roughness: 0.95,
      metalness: 0.02,
    });

    const roomWidth = maxSeatX * 2 + 2;
    const baseFloor = new THREE.Mesh(new THREE.PlaneGeometry(roomWidth + 4, roomDepth + 4), carpetMat);
    baseFloor.rotation.x = -Math.PI / 2;
    baseFloor.position.set(0, -0.1, roomCenterZ);
    baseFloor.receiveShadow = true;
    scene.add(baseFloor);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 12, roomDepth + 2), wallMat);
    leftWall.position.set(-maxSeatX - 0.5, 5.2, roomCenterZ);
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 12, roomDepth + 2), wallMat);
    rightWall.position.set(maxSeatX + 0.5, 5.2, roomCenterZ);
    scene.add(rightWall);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(roomWidth + 1, 12, 0.4), wallMat);
    backWall.position.set(0, 5.2, roomBackZ);
    scene.add(backWall);

    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(roomWidth + 1, 0.4, roomDepth + 2), wallMat);
    ceiling.position.set(0, 10.6, roomCenterZ);
    scene.add(ceiling);

    const sconceMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 1.4,
      roughness: 0.3,
    });
    for (let z = -8; z <= roomBackZ - 3; z += 4.2) {
      const ribL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 9.0, 0.45), trimMat);
      ribL.position.set(-maxSeatX - 0.2, 4.7, z);
      scene.add(ribL);

      const ribR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 9.0, 0.45), trimMat);
      ribR.position.set(maxSeatX + 0.2, 4.7, z);
      scene.add(ribR);

      const sconceL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.16), sconceMat);
      sconceL.position.set(-maxSeatX - 0.06, 4.8, z);
      scene.add(sconceL);

      const sconceR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.16), sconceMat);
      sconceR.position.set(maxSeatX + 0.06, 4.8, z);
      scene.add(sconceR);
    }

    // Curved Cinema Screen
    const screenTex = createScreenCanvasTexture(showInfo?.movie, showInfo);
    const screenMat = new THREE.MeshStandardMaterial({
      map: screenTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: screenTex,
      emissiveIntensity: 0.72,
      roughness: 0.35,
      metalness: 0.05,
    });
    const screenRadius = 26;
    const screenArc = 0.62;
    const screenGeo = new THREE.CylinderGeometry(
      screenRadius,
      screenRadius,
      6.4,
      48,
      1,
      true,
      Math.PI - screenArc / 2,
      screenArc
    );
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, 4.1, 13.5);
    scene.add(screenMesh);

    const stageMesh = new THREE.Mesh(
      new THREE.BoxGeometry(17.5, 0.75, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x0f0f13, roughness: 0.85 })
    );
    stageMesh.position.set(0, 0.28, -11.4);
    scene.add(stageMesh);

    const stageLedMat = new THREE.MeshStandardMaterial({
      color: 0xe50914,
      emissive: 0xe50914,
      emissiveIntensity: 1.4,
    });
    const stageLed = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.05, 0.06), stageLedMat);
    stageLed.position.set(0, 0.66, -10.3);
    scene.add(stageLed);

    const curtainMat = new THREE.MeshStandardMaterial({
      color: 0x2b080c,
      roughness: 0.9,
      metalness: 0.05,
    });
    const curtainL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 8.2, 0.6), curtainMat);
    curtainL.position.set(-8.6, 4.1, -11.8);
    scene.add(curtainL);
    const curtainR = new THREE.Mesh(new THREE.BoxGeometry(1.4, 8.2, 0.6), curtainMat);
    curtainR.position.set(8.6, 4.1, -11.8);
    scene.add(curtainR);

    // Dynamic Raked Risers & Aisle Strip Lighting matching custom screen rows
    const aisleLightMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.1,
    });
    const riserMat = new THREE.MeshStandardMaterial({ color: 0x18151a, roughness: 0.9 });
    riserLayout.forEach(({ y, z, hasAisle, aisleX }) => {
      const riser = new THREE.Mesh(new THREE.BoxGeometry(roomWidth - 1.2, 0.32 + y, 1.72), riserMat);
      riser.position.set(0, (y - 0.16) / 2, z);
      riser.receiveShadow = true;
      scene.add(riser);

      if (hasAisle) {
        const stripL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.9), aisleLightMat);
        stripL.position.set(aisleX - 0.35, y + 0.02, z);
        scene.add(stripL);
        const stripR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.9), aisleLightMat);
        stripR.position.set(aisleX + 0.35, y + 0.02, z);
        scene.add(stripR);
      }
    });

    // Unified Color Palette Matching 2D Layout Exactly:
    // Available = Green | Selected = Blue | Booked = Red | Unavailable = Grey
    const seatMaterials = {
      available: new THREE.MeshStandardMaterial({
        color: 0x16a34a,
        roughness: 0.68,
        metalness: 0.08,
      }),
      selected: new THREE.MeshStandardMaterial({
        color: 0x2563eb,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.55,
        roughness: 0.42,
        metalness: 0.1,
      }),
      activeSelected: new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        emissive: 0x2563eb,
        emissiveIntensity: 0.8,
        roughness: 0.35,
        metalness: 0.12,
      }),
      booked: new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        emissive: 0x7f1d1d,
        emissiveIntensity: 0.25,
        roughness: 0.78,
        metalness: 0.05,
      }),
      unavailable: new THREE.MeshStandardMaterial({
        color: 0x52525b,
        emissive: 0x18181b,
        emissiveIntensity: 0.1,
        roughness: 0.88,
        metalness: 0.04,
      }),
      armrest: new THREE.MeshStandardMaterial({ color: 0x0f0f12, roughness: 0.5, metalness: 0.35 }),
    };

    const seatPadGeo = new THREE.BoxGeometry(0.56, 0.14, 0.54);
    const seatBackGeo = new THREE.BoxGeometry(0.56, 0.68, 0.14);
    const reclinerBackGeo = new THREE.BoxGeometry(0.68, 0.78, 0.18);
    const armGeo = new THREE.BoxGeometry(0.08, 0.24, 0.5);
    const plinthGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);

    const interactiveMeshes = [];
    const seatRecords = [];

    seatLayout.forEach((seat) => {
      const group = new THREE.Group();
      group.position.set(seat.x, seat.y, seat.z);

      const isRecliner = seat.category.toLowerCase() === 'recliner';
      const plinth = new THREE.Mesh(plinthGeo, seatMaterials.armrest);
      plinth.position.set(0, 0.16, 0);
      group.add(plinth);

      const pad = new THREE.Mesh(seatPadGeo, seatMaterials.available);
      pad.position.set(0, 0.36, -0.04);
      pad.userData = { seatId: seat.id, category: seat.category, price: seat.price };
      group.add(pad);

      const back = new THREE.Mesh(
        isRecliner ? reclinerBackGeo : seatBackGeo,
        seatMaterials.available
      );
      back.position.set(0, 0.72, 0.2);
      back.rotation.x = isRecliner ? 0.18 : 0.08;
      back.userData = { seatId: seat.id, category: seat.category, price: seat.price };
      group.add(back);

      const armOffset = isRecliner ? 0.38 : 0.32;
      const armL = new THREE.Mesh(armGeo, seatMaterials.armrest);
      armL.position.set(-armOffset, 0.52, -0.02);
      group.add(armL);

      const armR = new THREE.Mesh(armGeo, seatMaterials.armrest);
      armR.position.set(armOffset, 0.52, -0.02);
      group.add(armR);

      scene.add(group);
      interactiveMeshes.push(pad, back);
      seatRecords.push({ seat, pad, back, group });
    });

    // Golden floor ring highlighting the current eye-level camera seat
    const markerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.03, 10, 28),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xfbbf24,
        emissiveIntensity: 1.5,
      })
    );
    markerRing.rotation.x = Math.PI / 2;
    scene.add(markerRing);

    const refreshMaterials = () => {
      const sel = selectedIdsRef.current;
      const bkd = bookedSetRef.current;
      const unav = unavailableSetRef.current;
      const activeId = activeSeatRef.current?.id;

      seatRecords.forEach(({ seat, pad, back }) => {
        let mat = seatMaterials.available; // Green
        if (bkd.has(seat.id)) {
          mat = seatMaterials.booked; // Red
        } else if (unav.has(seat.id)) {
          mat = seatMaterials.unavailable; // Grey
        } else if (sel.has(seat.id)) {
          mat = seat.id === activeId ? seatMaterials.activeSelected : seatMaterials.selected; // Blue
        }

        pad.material = mat;
        back.material = mat;
      });

      if (activeSeatRef.current) {
        markerRing.position.set(
          activeSeatRef.current.x,
          activeSeatRef.current.y + 0.05,
          activeSeatRef.current.z
        );
      }
    };

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 2.0;
    controls.maxDistance = 14.0;
    controls.maxPolarAngle = Math.PI * 0.62;
    controls.minPolarAngle = Math.PI * 0.24;

    const desiredPos = new THREE.Vector3();
    const desiredTarget = new THREE.Vector3();
    let transitioning = false;

    const computeEyeFraming = (seat) => {
      const s = seat || activeSeatRef.current;
      if (!s) return;
      desiredPos.set(s.x, s.eyeY, s.z - 0.14);
      const rowRatio = s.rowNumber / Math.max(1, s.totalRows);
      const lookY = rowRatio <= 0.25 ? 4.35 : rowRatio <= 0.65 ? 3.85 : 3.55;
      desiredTarget.set(s.x * 0.18, lookY, -10.5);
    };

    const snapToSeat = (immediate = false) => {
      computeEyeFraming(activeSeatRef.current);
      if (immediate) {
        camera.position.copy(desiredPos);
        controls.target.copy(desiredTarget);
        camera.fov = zoomFovRef.current;
        camera.updateProjectionMatrix();
        controls.update();
        transitioning = false;
      } else {
        transitioning = true;
      }
    };

    refreshMaterials();
    snapToSeat(true);

    let rafId = 0;
    let renderNeeded = true;
    let lastTime = performance.now();

    const requestRender = () => {
      renderNeeded = true;
    };

    controls.addEventListener('change', requestRender);

    sceneApiRef.current = {
      refreshMaterials,
      snapToSeat,
      requestRender,
    };

    const tick = (now) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      let moving = false;
      if (transitioning) {
        const lambda = 7.5;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPos.x, lambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPos.y, lambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPos.z, lambda, dt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTarget.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTarget.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTarget.z, lambda, dt);

        if (
          camera.position.distanceTo(desiredPos) < 0.015 &&
          controls.target.distanceTo(desiredTarget) < 0.015
        ) {
          camera.position.copy(desiredPos);
          controls.target.copy(desiredTarget);
          transitioning = false;
        }
        moving = true;
      }

      if (Math.abs(camera.fov - zoomFovRef.current) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, zoomFovRef.current, 10, dt);
        camera.updateProjectionMatrix();
        moving = true;
      }

      const controlsChanged = controls.update();
      if (renderNeeded || moving || controlsChanged) {
        renderer.render(scene, camera);
        renderNeeded = false;
      }
    };
    rafId = requestAnimationFrame(tick);

    const raycaster = new THREE.Raycaster();
    const pointerDownPos = { x: 0, y: 0 };

    const handlePointerDown = (e) => {
      transitioning = false;
      pointerDownPos.x = e.clientX;
      pointerDownPos.y = e.clientY;
    };

    const handlePointerUp = (e) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        const { seatId, category, price } = hits[0].object.userData || {};
        if (!seatId) return;
        if (bookedSetRef.current.has(seatId) || unavailableSetRef.current.has(seatId)) return;
        setActiveSeatId(seatId);
        onToggleSeatRef.current(seatId, category, price);
      }
    };

    const handleWheel = (e) => {
      e.preventDefault();
      setZoomFov((prev) => Math.min(78, Math.max(34, prev + (e.deltaY > 0 ? 3 : -3))));
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('wheel', handleWheel, { passive: false });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 320);
        const h = Math.max(entry.contentRect.height, 320);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('wheel', handleWheel);
      controls.dispose();
      screenTex.dispose();
      envTex.dispose();
      pmrem.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [isOpen, seatLayout, riserLayout, showInfo]);

  if (!isOpen) return null;

  const handleResetView = () => {
    setZoomFov(56);
    sceneApiRef.current.snapToSeat(false);
    sceneApiRef.current.requestRender();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#07070A] text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Interactive 3D Cinema Seat View"
    >
      {/* Top Bar HUD (solid opaque contrast, zero backdrop-blur over WebGL) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-[#101014] px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded bg-[#E50914] px-2.5 py-1 text-[11px] font-bold tracking-wide text-white">
            <Eye className="h-3.5 w-3.5" />
            <span>3D SEAT VIEW</span>
          </span>
          <div>
            <h2 className="font-display text-sm font-bold text-white sm:text-base">
              {showInfo?.movie?.title} · {showInfo?.theatre?.name}
            </h2>
            <p className="text-[11px] text-zinc-400">
              {showInfo?.screenName} · {showInfo?.slot?.time} IST · Synchronized {rows.length}-Row
              Auditorium · Click any green/blue seat in 3D or sidebar
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:border-[#E50914] hover:bg-zinc-800"
        >
          <X className="h-4 w-4 text-[#E50914]" />
          <span>Close Preview</span>
        </button>
      </div>

      {/* Main 3D Stage + Right Perspective Drawer */}
      <div className="relative flex flex-1 flex-col overflow-hidden lg:flex-row">
        <div className="relative flex-1 bg-[#07070B]">
          {webglFailed ? (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center">
              <div className="w-full max-w-2xl rounded-xl border border-zinc-800 bg-[#121216] p-6">
                <p className="text-xs font-semibold text-[#E50914]">
                  2D SIGHTLINE PERSPECTIVE FALLBACK
                </p>
                <div
                  className="mx-auto mt-4 flex items-center justify-center rounded-lg border-2 border-[#E50914]/70 bg-gradient-to-b from-red-950/50 to-zinc-950 font-display font-bold tracking-wide text-white transition-all"
                  style={{
                    width: `${Math.max(58, 98 - (activeSeat?.rowNumber || 4) * 5)}%`,
                    height: `${Math.max(96, 175 - (activeSeat?.rowNumber || 4) * 9)}px`,
                    transform: `perspective(600px) rotateY(${
                      ((activeSeat?.num || 6) - (activeSeat?.count || 12) / 2) * -1.8
                    }deg)`,
                  }}
                >
                  {showInfo?.movie?.title} · {showInfo?.slot?.format}
                </div>
                <p className="mt-4 text-xs text-zinc-400">
                  Simulated screen scale &amp; angle from Seat {activeSeat?.id} (Row {activeSeat?.row}).
                </p>
              </div>
            </div>
          ) : (
            <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
          )}

          {/* Camera Zoom & Reset Controls */}
          <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-lg border border-zinc-800 bg-[#121216] p-1.5 shadow-xl">
            <button
              type="button"
              onClick={() => setZoomFov((f) => Math.max(34, f - 6))}
              className="inline-flex cursor-pointer items-center gap-1 rounded px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
              title="Zoom In"
            >
              <ZoomIn className="h-3.5 w-3.5 text-[#E50914]" />
              <span>Zoom In</span>
            </button>
            <button
              type="button"
              onClick={() => setZoomFov((f) => Math.min(78, f + 6))}
              className="inline-flex cursor-pointer items-center gap-1 rounded px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
              title="Zoom Out"
            >
              <ZoomOut className="h-3.5 w-3.5 text-[#E50914]" />
              <span>Zoom Out</span>
            </button>
            <button
              type="button"
              onClick={handleResetView}
              className="inline-flex cursor-pointer items-center gap-1 rounded border-l border-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
              title="Reset to Eye Level"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset View</span>
            </button>
          </div>
        </div>

        {/* Live Perspective HUD & Interactive Seat Switcher Sidebar */}
        <aside className="w-full shrink-0 overflow-y-auto border-t border-zinc-800 bg-[#101014] p-4 lg:w-92 lg:border-l lg:border-t-0">
          {/* Active Seat Telemetry */}
          <div className="rounded-xl border border-zinc-800 bg-[#16161B] p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#E50914]">VIEWING FROM SEAT</span>
              <span className="font-mono text-xs text-zinc-300">
                {activeSeat ? formatINR(activeSeat.price || getSeatPrice(activeSeat.category)) : ''}
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="font-mono text-3xl font-bold text-white">{activeSeat?.id || '—'}</span>
              <span className="text-xs font-medium text-zinc-300">
                Row {activeSeat?.row || '—'} (Row {activeSeat?.rowNumber || 1} of {rows.length}) ·{' '}
                {activeSeat?.category || ''}
              </span>
            </div>

            <dl className="mt-4 space-y-2 border-t border-zinc-800 pt-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-zinc-400">
                  <Compass className="h-3.5 w-3.5 text-[#E50914]" />
                  <span>Screen Direction</span>
                </dt>
                <dd className="font-medium text-white">{perspectiveInfo.direction}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-zinc-400">
                  <Sparkles className="h-3.5 w-3.5 text-[#E50914]" />
                  <span>Viewing Perspective</span>
                </dt>
                <dd className="text-right font-medium text-zinc-200">
                  {perspectiveInfo.perspective}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-zinc-400">
                  {zoomFov < 50 ? (
                    <Maximize2 className="h-3.5 w-3.5 text-[#E50914]" />
                  ) : (
                    <Minimize2 className="h-3.5 w-3.5 text-[#E50914]" />
                  )}
                  <span>Camera Lens</span>
                </dt>
                <dd className="font-mono text-zinc-300">{Math.round(zoomFov)}° FOV</dd>
              </div>
            </dl>
          </div>

          {/* Unified Color Legend */}
          <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg border border-zinc-800 bg-[#16161B] p-3 text-[11px] text-zinc-300">
            <span className="inline-flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-emerald-600" />
              Available (Green)
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-blue-600" />
              Selected (Blue)
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-red-600" />
              Booked (Red)
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-zinc-600" />
              Unavailable (Grey)
            </span>
          </div>

          {/* Selected Seats Quick Camera Switcher */}
          <div className="mt-4">
            <h3 className="text-xs font-semibold text-zinc-200">
              Your Selected Seats ({selectedSeats.length}/8)
            </h3>
            {selectedSeats.length === 0 ? (
              <p className="mt-1.5 text-[11px] text-zinc-400">
                Previewing recommended seat {recommendedSeatId}. Click any green seat in 3D or below
                to select and preview from it.
              </p>
            ) : (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selectedSeats.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveSeatId(s.id)}
                    className={`cursor-pointer rounded px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                      activeSeat?.id === s.id
                        ? 'bg-blue-600 text-white ring-2 ring-amber-400'
                        : 'border border-blue-500/60 bg-blue-600/20 text-blue-200 hover:bg-blue-600/40'
                    }`}
                  >
                    {s.id}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Synchronized Mini Seat Selector */}
          <div className="mt-5 border-t border-zinc-800 pt-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-zinc-200">
                Screen Map ({showInfo?.screenName})
              </h3>
              <span className="text-[10px] text-zinc-500">Click seat to jump &amp; toggle</span>
            </div>
            <div className="space-y-1.5">
              {rows.map((rowObj) => {
                const rowLabel = rowObj.rowLabel || rowObj.row;
                const count = rowObj.seatCount || rowObj.count || 12;
                const aisleAfter = Number.isFinite(Number(rowObj.aisleAfter))
                  ? Number(rowObj.aisleAfter)
                  : Math.floor(count / 2);

                return (
                  <div key={rowLabel} className="flex items-center gap-1.5">
                    <span className="w-4 font-mono text-[10px] font-semibold text-zinc-500">
                      {rowLabel}
                    </span>
                    <div className="flex flex-1 flex-wrap gap-1">
                      {Array.from({ length: count }, (_, idx) => {
                        const num = idx + 1;
                        const seatId = `${rowLabel}${num}`;
                        const isBooked = bookedSet.has(seatId);
                        const isUnavailable = unavailableSet.has(seatId);
                        const isSelected = selectedSeats.some((s) => s.id === seatId);
                        const isActiveEye = activeSeat?.id === seatId;
                        const gap = aisleAfter > 0 && num === aisleAfter && num < count ? 'mr-1.5' : '';

                        return (
                          <button
                            key={seatId}
                            type="button"
                            disabled={isBooked || isUnavailable}
                            onClick={() => {
                              setActiveSeatId(seatId);
                              onToggleSeat(seatId, rowObj.category, rowObj.price);
                            }}
                            title={`${seatId} · ${rowObj.category} · ${formatINR(rowObj.price)}`}
                            className={`h-5 w-5 rounded font-mono text-[9px] transition-colors ${gap} ${
                              isBooked
                                ? 'cursor-not-allowed bg-red-600/85 text-white'
                                : isUnavailable
                                ? 'cursor-not-allowed bg-zinc-700 text-zinc-400'
                                : isSelected
                                ? `cursor-pointer bg-blue-600 font-bold text-white ${
                                    isActiveEye ? 'ring-2 ring-amber-400' : ''
                                  }`
                                : `cursor-pointer border border-emerald-500/70 bg-emerald-600/30 text-emerald-200 hover:bg-emerald-600/60 ${
                                    isActiveEye ? 'ring-2 ring-amber-400' : ''
                                  }`
                            }`}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-center font-mono text-[10px] tracking-widest text-zinc-500">
              ▲ SCREEN DIRECTION ▲
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
