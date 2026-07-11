"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Sky } from "@react-three/drei";
import * as THREE from "three";
import Link from "next/link";

// ═══════════════════════════════════════════════════════════
//  CONSTANTS & CONFIG
// ═══════════════════════════════════════════════════════════

const WALK_SPEED = 0.08;
const RUN_SPEED = 0.18;
const FLY_SPEED = 0.12;
const CAMERA_HEIGHT = 1.65;
const BASE_SCALE = 1.5;
const BASE_FLOOR_HEIGHT = 3.2;
const TURN_SPEED = 0.025;

const ROOM_COLORS = {
  living:   { floor: "#cbd5e1", wall: "#e2e8f0", accent: "#3b82f6" },
  kitchen:  { floor: "#fde68a", wall: "#fef3c7", accent: "#f59e0b" },
  bathroom: { floor: "#f0abfc", wall: "#fae8ff", accent: "#a855f7" },
  bedroom:  { floor: "#c7d2fe", wall: "#e0e7ff", accent: "#6366f1" },
  parking:  { floor: "#475569", wall: "#334155", accent: "#94a3b8" },
  pooja:    { floor: "#fef08a", wall: "#fefce8", accent: "#d97706" },
  study:    { floor: "#bae6fd", wall: "#e0f2fe", accent: "#0284c7" },
  balcony:  { floor: "#a7f3d0", wall: "#d1fae5", accent: "#10b981" },
  stairs:   { floor: "#ddd6fe", wall: "#ede9fe", accent: "#7c3aed" },
  default:  { floor: "#e2e8f0", wall: "#f1f5f9", accent: "#64748b" },
};

const ROOM_ICONS = {
  living: "🛋️", kitchen: "🍳", bathroom: "🛁", bedroom: "🛏️",
  parking: "🚗", pooja: "⛩️", study: "📚", balcony: "🌿", stairs: "🪜",
};

// ═══════════════════════════════════════════════════════════
//  LOAD HOUSE DATA
// ═══════════════════════════════════════════════════════════

function loadHouseData() {
  try {
    const stored = localStorage.getItem("houseData");
    if (stored) return JSON.parse(stored);
  } catch (e) {
    // fall through to default data if parsing/storage fails
  }
  return {
    floorsCount: 2,
    houseType: "Villa",
    totalArea: 1500,
    scale: 1,
    rooms: [
      { id: "hall_0",    name: "Living Hall",  type: "living",   area: 300, floor: 0, x: 0, z: 0, w: 8, h: 6 },
      { id: "kitchen_0", name: "Kitchen",      type: "kitchen",  area: 150, floor: 0, x: 8, z: 0, w: 4, h: 4 },
      { id: "bath_0",    name: "Bathroom 1",   type: "bathroom", area: 80,  floor: 0, x: 8, z: 4, w: 4, h: 2 },
      { id: "bed_1",     name: "Bedroom 1",    type: "bedroom",  area: 240, floor: 1, x: 0, z: 0, w: 6, h: 6 },
      { id: "bed_2",     name: "Bedroom 2",    type: "bedroom",  area: 200, floor: 1, x: 6, z: 0, w: 6, h: 6 },
      { id: "bath_1",    name: "Bathroom 2",   type: "bathroom", area: 80,  floor: 1, x: 0, z: 6, w: 4, h: 3 },
      { id: "stairs_0",  name: "Staircase",    type: "stairs",   area: 80,  floor: 0, x: 4, z: 9, w: 4, h: 3 },
      { id: "stairs_1",  name: "Staircase",    type: "stairs",   area: 80,  floor: 1, x: 4, z: 9, w: 4, h: 3 },
    ],
  };
}

// ═══════════════════════════════════════════════════════════
//  ROOM GEOMETRY HELPERS
// ═══════════════════════════════════════════════════════════

function getRoomWorldBounds(room) {
  const cx = (room.x + room.w / 2 - 6) * BASE_SCALE;
  const cz = (room.z + room.h / 2 - 6) * BASE_SCALE;
  const floorY = room.floor * BASE_FLOOR_HEIGHT;
  const halfW = (room.w * BASE_SCALE) / 2;
  const halfD = (room.h * BASE_SCALE) / 2;
  return { cx, cz, floorY, halfW, halfD };
}

function getRoomAtPosition(rooms, px, py, pz) {
  for (const room of rooms) {
    const { cx, cz, floorY, halfW, halfD } = getRoomWorldBounds(room);
    const margin = 0.3;
    if (
      px >= cx - halfW + margin && px <= cx + halfW - margin &&
      pz >= cz - halfD + margin && pz <= cz + halfD - margin &&
      py >= floorY - 0.5 && py <= floorY + BASE_FLOOR_HEIGHT + 0.5
    ) return room;
  }
  return null;
}

// ═══════════════════════════════════════════════════════════
//  FURNITURE COMPONENTS
// ═══════════════════════════════════════════════════════════

function BedFurniture() {
  return (
    <group>
      <mesh position={[0, 0.15, 0]} castShadow>
        <boxGeometry args={[1.8, 0.3, 1.6]} />
        <meshStandardMaterial color="#8b5cf6" roughness={0.8} />
      </mesh>
      <mesh position={[-0.82, 0.55, 0]} castShadow>
        <boxGeometry args={[0.1, 0.9, 1.6]} />
        <meshStandardMaterial color="#6d28d9" roughness={0.7} />
      </mesh>
      <mesh position={[0.05, 0.32, 0]} castShadow>
        <boxGeometry args={[1.6, 0.22, 1.5]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
      </mesh>
      <mesh position={[-0.55, 0.45, 0.38]} castShadow>
        <boxGeometry args={[0.28, 0.1, 0.48]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.9} />
      </mesh>
      <mesh position={[-0.55, 0.45, -0.38]} castShadow>
        <boxGeometry args={[0.28, 0.1, 0.48]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.9} />
      </mesh>
      <mesh position={[0.42, 0.44, 0]} castShadow>
        <boxGeometry args={[0.75, 0.04, 1.51]} />
        <meshStandardMaterial color="#c4b5fd" roughness={0.8} />
      </mesh>
    </group>
  );
}

function SofaFurniture() {
  return (
    <group>
      <mesh position={[0, 0.22, -0.2]} castShadow>
        <boxGeometry args={[2.0, 0.3, 0.8]} />
        <meshStandardMaterial color="#3b82f6" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.55, -0.55]} castShadow>
        <boxGeometry args={[2.0, 0.6, 0.2]} />
        <meshStandardMaterial color="#2563eb" roughness={0.8} />
      </mesh>
      {[-0.95, 0.95].map((x, i) => (
        <mesh key={i} position={[x, 0.38, -0.2]} castShadow>
          <boxGeometry args={[0.15, 0.48, 0.8]} />
          <meshStandardMaterial color="#2563eb" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 0.1, 0.6]} castShadow>
        <boxGeometry args={[1.0, 0.06, 0.55]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.7} />
      </mesh>
    </group>
  );
}

function KitchenFurniture() {
  return (
    <group>
      <mesh position={[0, 0.42, -0.42]} castShadow>
        <boxGeometry args={[2.0, 0.84, 0.6]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.84, -0.42]} castShadow>
        <boxGeometry args={[2.02, 0.04, 0.62]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>
      <mesh position={[0.72, 0.82, 0.1]} castShadow>
        <boxGeometry args={[0.55, 1.64, 0.55]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.6} metalness={0.3} />
      </mesh>
    </group>
  );
}

function BathroomFurniture() {
  return (
    <group>
      <mesh position={[0.4, 0.28, -0.22]} castShadow>
        <boxGeometry args={[1.5, 0.55, 0.7]} />
        <meshStandardMaterial color="#f0abfc" roughness={0.5} />
      </mesh>
      <mesh position={[0.4, 0.5, -0.22]} castShadow>
        <boxGeometry args={[1.4, 0.03, 0.6]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} />
      </mesh>
      <mesh position={[-0.62, 0.22, 0.28]} castShadow>
        <boxGeometry args={[0.45, 0.44, 0.55]} />
        <meshStandardMaterial color="#e9d5ff" roughness={0.5} />
      </mesh>
      <mesh position={[-0.62, 0.56, 0.5]} castShadow>
        <boxGeometry args={[0.45, 0.36, 0.22]} />
        <meshStandardMaterial color="#f5f3ff" roughness={0.4} />
      </mesh>
    </group>
  );
}

function PoojaFurniture() {
  return (
    <group>
      <mesh position={[0, 0.22, 0]} castShadow>
        <boxGeometry args={[1.2, 0.44, 1.2]} />
        <meshStandardMaterial color="#b45309" roughness={0.6} />
      </mesh>
      {[[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([px, pz], i) => (
        <mesh key={i} position={[px, 0.72, pz]} castShadow>
          <cylinderGeometry args={[0.035, 0.035, 0.62]} />
          <meshStandardMaterial color="#92400e" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 1.14, 0]} castShadow>
        <coneGeometry args={[0.72, 0.42, 4]} />
        <meshStandardMaterial color="#d97706" roughness={0.5} />
      </mesh>
      <pointLight position={[0, 0.6, 0]} intensity={2.2} color="#f59e0b" distance={5} />
    </group>
  );
}

function StudyFurniture() {
  return (
    <group>
      <mesh position={[0, 0.72, -0.22]} castShadow>
        <boxGeometry args={[1.5, 0.05, 0.7]} />
        <meshStandardMaterial color="#0284c7" roughness={0.6} />
      </mesh>
      {[[-0.7, -0.5], [0.7, -0.5], [-0.7, 0.1], [0.7, 0.1]].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 0.36, lz]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.72]} />
          <meshStandardMaterial color="#0c4a6e" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 0.74, -0.16]} castShadow>
        <boxGeometry args={[0.32, 0.012, 0.24]} />
        <meshStandardMaterial color="#0f172a" roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.84, -0.28]} rotation={[Math.PI / 6, 0, 0]} castShadow>
        <boxGeometry args={[0.3, 0.21, 0.012]} />
        <meshStandardMaterial color="#1e293b" roughness={0.3} />
      </mesh>
    </group>
  );
}

function CarFurniture() {
  const wheelPositions = [[0.9, 0.7], [-0.9, 0.7], [0.9, -0.7], [-0.9, -0.7]];
  return (
    <group>
      <mesh position={[0, 0.24, 0]} castShadow>
        <boxGeometry args={[3.2, 0.48, 1.4]} />
        <meshStandardMaterial color="#ef4444" roughness={0.4} metalness={0.4} />
      </mesh>
      <mesh position={[-0.2, 0.62, 0]} castShadow>
        <boxGeometry args={[1.8, 0.36, 1.26]} />
        <meshStandardMaterial color="#93c5fd" roughness={0.2} metalness={0.1} transparent opacity={0.6} />
      </mesh>
      {wheelPositions.map(([wx, wz], i) => (
        <mesh key={i} position={[wx, 0.13, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.27, 0.27, 0.17, 18]} />
          <meshStandardMaterial color="#0f172a" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function StairsFurniture() {
  const steps = 9;
  return (
    <group position={[0, -0.5, 0]}>
      {Array.from({ length: steps }).map((_, i) => (
        <mesh key={i} position={[0, i * 0.32 + 0.16, -1.1 + i * 0.27]} castShadow receiveShadow>
          <boxGeometry args={[1.3, 0.32, 0.27]} />
          <meshStandardMaterial color="#7c3aed" roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function RoomFurniture({ type }) {
  switch (type) {
    case "bedroom":  return <BedFurniture />;
    case "living":   return <SofaFurniture />;
    case "kitchen":  return <KitchenFurniture />;
    case "bathroom": return <BathroomFurniture />;
    case "pooja":    return <PoojaFurniture />;
    case "study":    return <StudyFurniture />;
    case "parking":  return <CarFurniture />;
    case "stairs":   return <StairsFurniture />;
    default:         return null;
  }
}

// ═══════════════════════════════════════════════════════════
//  ROOM MESH
// ═══════════════════════════════════════════════════════════

function WalkthroughRoom({ room, isCurrentRoom, wallHeight = 2.8 }) {
  const colors = ROOM_COLORS[room.type] || ROOM_COLORS.default;
  const { cx, cz, floorY, halfW, halfD } = getRoomWorldBounds(room);
  const wH = wallHeight;
  const wT = 0.12;
  const fullW = halfW * 2;
  const fullD = halfD * 2;

  return (
    <group position={[cx, floorY, cz]}>
      {/* Floor */}
      <mesh position={[0, 0.01, 0]} receiveShadow>
        <boxGeometry args={[fullW, 0.08, fullD]} />
        <meshStandardMaterial color={colors.floor} roughness={0.85} />
      </mesh>

      {/* Ceiling */}
      <mesh position={[0, wH + 0.04, 0]}>
        <boxGeometry args={[fullW, 0.08, fullD]} />
        <meshStandardMaterial color="#f8fafc" roughness={1.0} />
      </mesh>

      {/* Back wall */}
      <mesh position={[0, wH / 2, -halfD + wT / 2]} castShadow receiveShadow>
        <boxGeometry args={[fullW, wH, wT]} />
        <meshStandardMaterial color={colors.wall} roughness={0.9} transparent opacity={0.92} />
      </mesh>

      {/* Front wall */}
      <mesh position={[0, wH / 2, halfD - wT / 2]} castShadow receiveShadow>
        <boxGeometry args={[fullW, wH, wT]} />
        <meshStandardMaterial color={colors.wall} roughness={0.9} transparent opacity={0.92} />
      </mesh>

      {/* Left wall */}
      <mesh position={[-halfW + wT / 2, wH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[wT, wH, fullD]} />
        <meshStandardMaterial color={colors.wall} roughness={0.9} transparent opacity={0.92} />
      </mesh>

      {/* Right wall */}
      <mesh position={[halfW - wT / 2, wH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[wT, wH, fullD]} />
        <meshStandardMaterial color={colors.wall} roughness={0.9} transparent opacity={0.92} />
      </mesh>

      {/* Threshold light strip */}
      <mesh position={[0, 0.08, -halfD + wT]}>
        <boxGeometry args={[fullW, 0.12, 0.02]} />
        <meshStandardMaterial color={colors.accent} emissive={colors.accent} emissiveIntensity={0.6} />
      </mesh>

      <pointLight
        position={[0, wH - 0.4, 0]}
        intensity={isCurrentRoom ? 2.5 : 1.0}
        color={isCurrentRoom ? "#ffffff" : "#fffbe6"}
        distance={halfW * 3.5}
        castShadow={isCurrentRoom}
      />

      <group position={[0, 0.08, 0]}>
        <RoomFurniture type={room.type} />
        {isCurrentRoom && (
          <mesh position={[0, wH * 0.4, 0]}>
            <sphereGeometry args={[0.08, 8, 8]} />
            <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.5} />
          </mesh>
        )}
      </group>
    </group>
  );
}

// ═══════════════════════════════════════════════════════════
//  TELEPORT MARKER
// ═══════════════════════════════════════════════════════════

function TeleportTarget({ position, active }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.rotation.y = clock.getElapsedTime() * 1.8;
      ref.current.position.y = position[1] + 0.12 + Math.sin(clock.getElapsedTime() * 2.5) * 0.05;
    }
  });
  return (
    <group ref={ref} position={position}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.28, 0.38, 32]} />
        <meshStandardMaterial
          color={active ? "#22d3ee" : "#64748b"}
          emissive={active ? "#0891b2" : "#334155"}
          emissiveIntensity={2}
          transparent
          opacity={0.85}
        />
      </mesh>
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.1, 0.15, 32]} />
        <meshStandardMaterial color={active ? "#67e8f9" : "#94a3b8"} transparent opacity={0.6} />
      </mesh>
    </group>
  );
}

// ═══════════════════════════════════════════════════════════
//  FIRST-PERSON CONTROLLER
// ═══════════════════════════════════════════════════════════

function FirstPersonController({ rooms, mode, onRoomChange, onPositionChange, enabled, teleportTarget }) {
  const { camera, gl } = useThree();
  const keys = useRef({});
  const yaw = useRef(0);
  const pitch = useRef(-0.15);
  const locked = useRef(false);
  const camPos = useRef(new THREE.Vector3(0, CAMERA_HEIGHT, 5));

  // Keep the internal position ref in sync whenever a teleport/floor-change happens.
  // Without this, the useFrame loop below overwrites camera.position back to the
  // old floor on the very next frame, which is why floor switches were snapping back.
  useEffect(() => {
    if (!teleportTarget) return;
    camPos.current.set(teleportTarget.x, teleportTarget.y + CAMERA_HEIGHT, teleportTarget.z);
    camera.position.copy(camPos.current);
  }, [teleportTarget, camera]);

  useEffect(() => {
    if (!enabled) return;
    const canvas = gl.domElement;

    const onLockChange = () => {
      locked.current = document.pointerLockElement === canvas;
    };
    const onCanvasClick = () => {
      if (mode === "walk" || mode === "fly") canvas.requestPointerLock();
    };

    document.addEventListener("pointerlockchange", onLockChange);
    canvas.addEventListener("click", onCanvasClick);

    return () => {
      document.removeEventListener("pointerlockchange", onLockChange);
      canvas.removeEventListener("click", onCanvasClick);
    };
  }, [gl, enabled, mode]);

  useEffect(() => {
    const onMove = (e) => {
      if (!locked.current) return;
      yaw.current -= e.movementX * 0.002;
      pitch.current -= e.movementY * 0.002;
      pitch.current = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, pitch.current));
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  useEffect(() => {
    const dn = (e) => { keys.current[e.code] = true; };
    const up = (e) => { keys.current[e.code] = false; };
    window.addEventListener("keydown", dn);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", dn);
      window.removeEventListener("keyup", up);
    };
  }, []);

  useFrame((_, delta) => {
    if (!enabled || mode === "orbit") return;

    const speed = keys.current["ShiftLeft"] ? RUN_SPEED : (mode === "fly" ? FLY_SPEED : WALK_SPEED);
    const dir = new THREE.Vector3();

    const fwd = new THREE.Vector3(-Math.sin(yaw.current), 0, -Math.cos(yaw.current));
    const right = new THREE.Vector3(Math.cos(yaw.current), 0, -Math.sin(yaw.current));

    if (keys.current["KeyW"] || keys.current["ArrowUp"])    dir.add(fwd);
    if (keys.current["KeyS"] || keys.current["ArrowDown"])  dir.sub(fwd);
    if (keys.current["KeyA"] || keys.current["ArrowLeft"])  dir.sub(right);
    if (keys.current["KeyD"] || keys.current["ArrowRight"]) dir.add(right);

    if (mode === "fly") {
      if (keys.current["KeyQ"]) dir.y -= 1;
      if (keys.current["KeyE"]) dir.y += 1;
    }

    if (keys.current["ArrowLeft"]  && !locked.current) yaw.current += TURN_SPEED;
    if (keys.current["ArrowRight"] && !locked.current) yaw.current -= TURN_SPEED;

    if (dir.length() > 0) dir.normalize().multiplyScalar(speed);

    camPos.current.add(dir);

    if (mode === "walk") {
      const room = getRoomAtPosition(rooms, camPos.current.x, camPos.current.y, camPos.current.z);
      const targetY = room ? room.floor * BASE_FLOOR_HEIGHT + CAMERA_HEIGHT : CAMERA_HEIGHT;
      camPos.current.y += (targetY - camPos.current.y) * 0.18;
    }

    camera.position.copy(camPos.current);
    const euler = new THREE.Euler(pitch.current, yaw.current, 0, "YXZ");
    camera.quaternion.setFromEuler(euler);

    const curRoom = getRoomAtPosition(rooms, camPos.current.x, camPos.current.y, camPos.current.z);
    onRoomChange(curRoom);
    onPositionChange({ x: camPos.current.x, y: camPos.current.y, z: camPos.current.z, yaw: yaw.current });
  });

  return null;
}

// ═══════════════════════════════════════════════════════════
//  ORBIT CAMERA RESET
// ═══════════════════════════════════════════════════════════

function OrbitCameraReset({ target }) {
  const { camera } = useThree();
  useEffect(() => {
    if (target) {
      camera.position.set(target.x + 6, target.y + 4, target.z + 6);
    }
  }, [target, camera]);
  return null;
}

// ═══════════════════════════════════════════════════════════
//  SCENE ENVIRONMENT
// ═══════════════════════════════════════════════════════════

function SceneEnvironment({ timeOfDay }) {
  return (
    <>
      {timeOfDay === "day" ? (
        <>
          <Sky sunPosition={[100, 40, 10]} turbidity={6} rayleigh={0.5} />
          <directionalLight
            position={[20, 30, 15]}
            intensity={2.0}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-far={80}
            shadow-camera-left={-30}
            shadow-camera-right={30}
            shadow-camera-top={30}
            shadow-camera-bottom={-30}
          />
          <directionalLight position={[-15, 10, -15]} intensity={0.35} />
        </>
      ) : (
        <>
          <directionalLight position={[10, 20, 10]} intensity={0.18} color="#93c5fd" />
          <directionalLight position={[-5, 5, -5]} intensity={0.1} color="#6366f1" />
          <pointLight position={[0, 12, 0]} intensity={1.2} color="#fbbf24" distance={30} />
        </>
      )}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color="#0f172a" roughness={1} />
      </mesh>
      <gridHelper args={[60, 60, "#1e293b", "#0f172a"]} position={[0, -0.04, 0]} />
    </>
  );
}

// ═══════════════════════════════════════════════════════════
//  CROSSHAIR HUD
// ═══════════════════════════════════════════════════════════

function CrosshairOverlay() {
  return (
    <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", pointerEvents: "none", zIndex: 20 }}>
      <div style={{ position: "relative", width: 24, height: 24 }}>
        <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: 1.5, background: "rgba(255,255,255,0.85)", transform: "translateY(-50%)" }} />
        <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 1.5, background: "rgba(255,255,255,0.85)", transform: "translateX(-50%)" }} />
        <div style={{ position: "absolute", top: "50%", left: "50%", width: 5, height: 5, borderRadius: "50%", background: "#22d3ee", transform: "translate(-50%,-50%)" }} />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  MINI-MAP
// ═══════════════════════════════════════════════════════════

function MiniMap({ rooms, playerPos, currentRoom }) {
  const canvasRef = useRef();
  const SIZE = 180;
  const PAD = 10;

  const allX = rooms.flatMap(r => [r.x, r.x + r.w]);
  const allZ = rooms.flatMap(r => [r.z, r.z + r.h]);
  const minX = Math.min(...allX), maxX = Math.max(...allX);
  const minZ = Math.min(...allZ), maxZ = Math.max(...allZ);
  const spanX = maxX - minX || 1, spanZ = maxZ - minZ || 1;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, SIZE, SIZE);

    ctx.fillStyle = "rgba(15,23,42,0.95)";
    ctx.fillRect(0, 0, SIZE, SIZE);

    const toCanvasX = (wx) => PAD + ((wx - minX) / spanX) * (SIZE - PAD * 2);
    const toCanvasZ = (wz) => PAD + ((wz - minZ) / spanZ) * (SIZE - PAD * 2);

    rooms.forEach(room => {
      const rx = toCanvasX(room.x);
      const rz = toCanvasZ(room.z);
      const rw = (room.w / spanX) * (SIZE - PAD * 2);
      const rd = (room.h / spanZ) * (SIZE - PAD * 2);
      const col = ROOM_COLORS[room.type] || ROOM_COLORS.default;
      const isActive = currentRoom?.id === room.id;

      ctx.fillStyle = isActive ? "#22d3ee" : col.floor;
      ctx.fillRect(rx, rz, rw, rd);
      ctx.strokeStyle = isActive ? "#06b6d4" : "#334155";
      ctx.lineWidth = isActive ? 2 : 1;
      ctx.strokeRect(rx, rz, rw, rd);

      if (rw > 20 && rd > 12) {
        ctx.fillStyle = isActive ? "#000" : "#1e293b";
        ctx.font = "8px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(room.name.split(" ")[0], rx + rw / 2, rz + rd / 2 + 3);
      }
    });

    if (playerPos) {
      const worldX = playerPos.x / BASE_SCALE + 6;
      const worldZ = playerPos.z / BASE_SCALE + 6;
      const px = toCanvasX(worldX);
      const pz = toCanvasZ(worldZ);

      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(-playerPos.yaw);
      ctx.fillStyle = "#22d3ee";
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(4, 5);
      ctx.lineTo(0, 2);
      ctx.lineTo(-4, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(px, pz, 5, 0, Math.PI * 2);
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }, [rooms, playerPos, currentRoom, minX, minZ, spanX, spanZ]);

  return (
    <div style={{
      position: "absolute", bottom: 80, right: 20, zIndex: 30,
      borderRadius: 10, overflow: "hidden",
      border: "1.5px solid rgba(6,182,212,0.4)",
      boxShadow: "0 8px 32px rgba(0,0,0,0.6)"
    }}>
      <div style={{
        background: "rgba(15,23,42,0.9)", padding: "4px 8px",
        fontSize: 9, fontWeight: 700, color: "#22d3ee",
        letterSpacing: "0.1em", textAlign: "center"
      }}>
        FLOOR MAP
      </div>
      <canvas ref={canvasRef} width={SIZE} height={SIZE} style={{ display: "block" }} />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  COMPASS WIDGET
// ═══════════════════════════════════════════════════════════

function CompassWidget({ yaw }) {
  const angle = (-yaw * 180 / Math.PI) % 360;
  const dirs = [
    { label: "N", deg: 0 }, { label: "E", deg: 90 },
    { label: "S", deg: 180 }, { label: "W", deg: 270 },
  ];
  return (
    <div style={{
      position: "absolute", top: 20, right: 20, zIndex: 30,
      width: 72, height: 72, borderRadius: "50%",
      background: "rgba(15,23,42,0.88)",
      border: "1.5px solid rgba(6,182,212,0.35)",
      display: "flex", alignItems: "center", justifyContent: "center",
      overflow: "hidden", boxShadow: "0 4px 20px rgba(0,0,0,0.5)"
    }}>
      <div style={{ position: "relative", width: 56, height: 56, transform: `rotate(${angle}deg)`, transition: "transform 0.1s" }}>
        {dirs.map(({ label, deg }) => {
          const rad = (deg * Math.PI) / 180;
          const x = 28 + Math.sin(rad) * 21;
          const y = 28 - Math.cos(rad) * 21;
          return (
            <span key={label} style={{
              position: "absolute", left: x - 6, top: y - 7,
              fontSize: 9, fontWeight: 900, color: label === "N" ? "#ef4444" : "#94a3b8",
              transform: `rotate(${-angle}deg)`, transition: "transform 0.1s",
              userSelect: "none",
            }}>
              {label}
            </span>
          );
        })}
        <div style={{ position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)", width: 2, height: "50%", background: "#ef4444", transformOrigin: "bottom" }} />
        <div style={{ position: "absolute", bottom: 0, left: "50%", transform: "translateX(-50%)", width: 2, height: "50%", background: "#64748b", transformOrigin: "top" }} />
      </div>
      <div style={{ position: "absolute", top: "50%", left: "50%", width: 5, height: 5, borderRadius: "50%", background: "#22d3ee", transform: "translate(-50%,-50%)" }} />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  ROOM INFO HUD
// ═══════════════════════════════════════════════════════════

function RoomInfoHUD({ room }) {
  const col = room ? (ROOM_COLORS[room.type] || ROOM_COLORS.default) : null;
  return (
    <div style={{
      position: "absolute", bottom: 20, left: "50%", transform: "translateX(-50%)",
      zIndex: 30, transition: "all 0.3s ease", pointerEvents: "none",
      minWidth: 260, maxWidth: 380,
    }}>
      {room ? (
        <div style={{
          background: "rgba(15,23,42,0.92)",
          border: `1.5px solid ${col.accent}55`,
          borderRadius: 12, padding: "10px 18px",
          display: "flex", alignItems: "center", gap: 12,
          backdropFilter: "blur(10px)",
          boxShadow: `0 8px 32px rgba(0,0,0,0.5), 0 0 0 1px ${col.accent}22`
        }}>
          <span style={{ fontSize: 28 }}>{ROOM_ICONS[room.type] || "🏠"}</span>
          <div>
            <div style={{ color: "#fff", fontWeight: 800, fontSize: 13 }}>{room.name}</div>
            <div style={{ color: "#94a3b8", fontSize: 10, marginTop: 2 }}>
              {room.area} sq.ft &middot; Floor {room.floor} &middot; <span style={{ color: col.accent }}>{room.type.toUpperCase()}</span>
            </div>
          </div>
          <div style={{
            marginLeft: "auto", width: 8, height: 8, borderRadius: "50%",
            background: col.accent, boxShadow: `0 0 8px ${col.accent}`,
          }} />
        </div>
      ) : (
        <div style={{
          background: "rgba(15,23,42,0.75)", border: "1px solid rgba(100,116,139,0.3)",
          borderRadius: 10, padding: "8px 16px", color: "#64748b", fontSize: 11,
          textAlign: "center", backdropFilter: "blur(8px)"
        }}>
          Move inside a room to see details
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  TELEPORT PANEL
// ═══════════════════════════════════════════════════════════

function TeleportPanel({ rooms, onTeleport, currentRoom }) {
  const floors = useMemo(() => {
    const map = {};
    rooms.forEach(r => {
      if (!map[r.floor]) map[r.floor] = [];
      map[r.floor].push(r);
    });
    return map;
  }, [rooms]);

  return (
    <div style={{
      position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)",
      zIndex: 30, width: 210,
      background: "rgba(15,23,42,0.93)", border: "1.5px solid rgba(6,182,212,0.25)",
      borderRadius: 14, padding: 14, backdropFilter: "blur(12px)",
      boxShadow: "0 16px 48px rgba(0,0,0,0.55)",
    }}>
      <div style={{ color: "#22d3ee", fontWeight: 800, fontSize: 11, letterSpacing: "0.12em", marginBottom: 10 }}>
        TELEPORT TO ROOM
      </div>
      <div style={{ maxHeight: 340, overflowY: "auto" }}>
        {Object.keys(floors).sort().map(fIdx => (
          <div key={fIdx}>
            <div style={{ color: "#475569", fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", padding: "6px 0 3px", textTransform: "uppercase" }}>
              {fIdx === "0" ? "Ground Floor" : `Floor ${fIdx}`}
            </div>
            {floors[fIdx].map(room => {
              const col = ROOM_COLORS[room.type] || ROOM_COLORS.default;
              const isActive = currentRoom?.id === room.id;
              return (
                <button
                  key={room.id}
                  onClick={() => onTeleport(room)}
                  style={{
                    width: "100%", marginBottom: 4, padding: "7px 10px",
                    background: isActive ? `${col.accent}22` : "rgba(30,41,59,0.7)",
                    border: `1px solid ${isActive ? col.accent : "rgba(51,65,85,0.6)"}`,
                    borderRadius: 8, cursor: "pointer",
                    display: "flex", alignItems: "center", gap: 8, textAlign: "left",
                    transition: "all 0.2s", color: isActive ? col.accent : "#cbd5e1",
                  }}
                >
                  <span style={{ fontSize: 16 }}>{ROOM_ICONS[room.type] || "🏠"}</span>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700 }}>{room.name}</div>
                    <div style={{ fontSize: 9, color: "#64748b" }}>{room.area} sqft</div>
                  </div>
                  {isActive && <span style={{ marginLeft: "auto", fontSize: 9, color: col.accent }}>HERE</span>}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  FLOOR SELECTOR
// ═══════════════════════════════════════════════════════════

function FloorSelector({ floorList, selectedFloor, onSelect }) {
  if (floorList.length <= 1) return null;
  const floorLabel = (f) => (f === 0 ? "Ground" : `Floor ${f}`);

  return (
    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
      <span style={{ color: "#475569", fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", marginRight: 2 }}>FLOOR</span>
      <button
        onClick={() => onSelect(null)}
        style={{
          padding: "6px 12px", borderRadius: 7, border: "1px solid",
          borderColor: selectedFloor === null ? "#22d3ee" : "rgba(51,65,85,0.6)",
          background: selectedFloor === null ? "rgba(34,211,238,0.15)" : "rgba(15,23,42,0.8)",
          color: selectedFloor === null ? "#22d3ee" : "#94a3b8",
          fontSize: 11, fontWeight: 700, cursor: "pointer", transition: "all 0.2s",
        }}
      >
        All
      </button>
      {floorList.map((f) => (
        <button
          key={f}
          onClick={() => onSelect(f)}
          style={{
            padding: "6px 12px", borderRadius: 7, border: "1px solid",
            borderColor: selectedFloor === f ? "#22d3ee" : "rgba(51,65,85,0.6)",
            background: selectedFloor === f ? "rgba(34,211,238,0.15)" : "rgba(15,23,42,0.8)",
            color: selectedFloor === f ? "#22d3ee" : "#94a3b8",
            fontSize: 11, fontWeight: 700, cursor: "pointer", transition: "all 0.2s",
          }}
        >
          {floorLabel(f)}
        </button>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  CONTROLS HELP
// ═══════════════════════════════════════════════════════════

function ControlsHelp({ mode }) {
  const items = mode === "walk" || mode === "fly"
    ? [
        ["Click canvas", "Lock mouse pointer"],
        ["W / A / S / D", "Move forward / strafe / back"],
        ["Arrow Keys", "Turn (no lock needed)"],
        ["Mouse", "Look around (when locked)"],
        ["Shift", "Run faster"],
        ["ESC", "Release mouse pointer"],
        ...(mode === "fly" ? [["Q / E", "Descend / Ascend"]] : []),
      ]
    : [["Drag", "Rotate view"], ["Scroll", "Zoom in/out"], ["Right-drag", "Pan"]];

  return (
    <div style={{
      position: "absolute", bottom: 80, left: 16, zIndex: 30,
      background: "rgba(15,23,42,0.88)", border: "1px solid rgba(51,65,85,0.7)",
      borderRadius: 10, padding: "10px 14px", minWidth: 210,
      backdropFilter: "blur(8px)"
    }}>
      <div style={{ color: "#64748b", fontWeight: 700, fontSize: 9, letterSpacing: "0.1em", marginBottom: 6 }}>
        CONTROLS - {mode.toUpperCase()} MODE
      </div>
      {items.map(([k, v]) => (
        <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 3 }}>
          <span style={{ color: "#22d3ee", fontSize: 10, fontWeight: 600 }}>{k}</span>
          <span style={{ color: "#94a3b8", fontSize: 10 }}>{v}</span>
        </div>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  MOBILE JOYSTICK
// ═══════════════════════════════════════════════════════════

function MobileJoystick({ onInput }) {
  const baseRef = useRef();
  const stickRef = useRef();
  const active = useRef(false);
  const startPos = useRef({ x: 0, y: 0 });
  const RADIUS = 40;

  const onTouchStart = (e) => {
    active.current = true;
    const t = e.touches[0];
    startPos.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchMove = (e) => {
    if (!active.current) return;
    const t = e.touches[0];
    let dx = t.clientX - startPos.current.x;
    let dy = t.clientY - startPos.current.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > RADIUS) { dx *= RADIUS / dist; dy *= RADIUS / dist; }
    if (stickRef.current) {
      stickRef.current.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    }
    onInput({ dx: dx / RADIUS, dy: dy / RADIUS });
  };

  const onTouchEnd = () => {
    active.current = false;
    if (stickRef.current) stickRef.current.style.transform = "translate(-50%,-50%)";
    onInput({ dx: 0, dy: 0 });
  };

  return (
    <div
      ref={baseRef}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      style={{
        position: "absolute", bottom: 80, left: "50%", transform: "translateX(-50%)",
        width: 100, height: 100, borderRadius: "50%",
        background: "rgba(15,23,42,0.75)", border: "2px solid rgba(6,182,212,0.35)",
        zIndex: 30, touchAction: "none",
      }}
    >
      <div ref={stickRef} style={{
        position: "absolute", top: "50%", left: "50%",
        transform: "translate(-50%,-50%)",
        width: 40, height: 40, borderRadius: "50%",
        background: "rgba(34,211,238,0.55)", border: "2px solid #22d3ee",
        transition: "transform 0.05s",
      }} />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  SCREENSHOT
// ═══════════════════════════════════════════════════════════

function useScreenshot(glRef) {
  const [flash, setFlash] = useState(false);
  const takeShot = useCallback(() => {
    if (!glRef.current) return;
    setFlash(true);
    setTimeout(() => setFlash(false), 300);
    const canvas = glRef.current;
    const link = document.createElement("a");
    link.download = `archai-walkthrough-${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }, [glRef]);
  return { flash, takeShot };
}

// ═══════════════════════════════════════════════════════════
//  MAIN PAGE
// ═══════════════════════════════════════════════════════════

export default function ARVRWalkthrough() {
  const data = useMemo(() => loadHouseData(), []);
  const rooms = data.rooms;

  const [navMode, setNavMode] = useState("walk");
  const [currentRoom, setCurrentRoom] = useState(null);
  const [selectedFloor, setSelectedFloor] = useState(null);
  const [playerPos, setPlayerPos] = useState({ x: 0, y: CAMERA_HEIGHT, z: 8, yaw: 0 });
  const [teleportTarget, setTeleportTarget] = useState(null);
  const [timeOfDay, setTimeOfDay] = useState("day");
  const [showMiniMap, setShowMiniMap] = useState(true);
  const [showTeleport, setShowTeleport] = useState(true);
  const [showControls, setShowControls] = useState(true);
  const [showCompass, setShowCompass] = useState(true);
  const [isLocked, setIsLocked] = useState(false);

  const glDomRef = useRef(null);
  const { flash, takeShot } = useScreenshot(glDomRef);
  const orbitRef = useRef();

  useEffect(() => {
    const fn = () => setIsLocked(!!document.pointerLockElement);
    document.addEventListener("pointerlockchange", fn);
    return () => document.removeEventListener("pointerlockchange", fn);
  }, []);

  const handleTeleport = useCallback((room) => {
    const { cx, cz, floorY } = getRoomWorldBounds(room);
    setTeleportTarget({ x: cx, y: floorY, z: cz });
    setPlayerPos(p => ({ ...p, x: cx, y: floorY + CAMERA_HEIGHT, z: cz }));
    setCurrentRoom(room);
    setSelectedFloor(prev => (prev !== null ? room.floor : prev));
  }, []);

  const floorList = useMemo(
    () => [...new Set(rooms.map(r => Number(r.floor)))].sort((a, b) => a - b),
    [rooms]
  );

  const visibleRooms = useMemo(
    () => (selectedFloor === null ? rooms : rooms.filter(r => Number(r.floor) === selectedFloor)),
    [rooms, selectedFloor]
  );

  const handleFloorSelect = useCallback((floor) => {
    setSelectedFloor(floor);
    if (floor !== null) {
      const floorRooms = rooms.filter(r => Number(r.floor) === floor);
      if (floorRooms.length > 0) {
        const { cx, cz, floorY } = getRoomWorldBounds(floorRooms[0]);
        setTeleportTarget({ x: cx, y: floorY, z: cz });
        setPlayerPos(p => ({ ...p, x: cx, y: floorY + CAMERA_HEIGHT, z: cz }));
        setCurrentRoom(floorRooms[0]);
      }
    }
  }, [rooms]);

  const teleportMarkers = useMemo(() => visibleRooms.map(room => {
    const { cx, cz, floorY } = getRoomWorldBounds(room);
    return { room, position: [cx, floorY + 0.06, cz] };
  }), [visibleRooms]);

  const effectiveFloors = Math.max(...rooms.map(r => Number(r.floor) + 1));
  const builtHeight = effectiveFloors * BASE_FLOOR_HEIGHT;
  const orbitDist = Math.max(20, builtHeight * 2.5);
  const orbitTargetY = builtHeight / 2;

  return (
    <div style={{ width: "100vw", height: "100vh", background: "#0a0f1a", overflow: "hidden", position: "relative", fontFamily: "'Inter',system-ui,sans-serif" }}>

      {/* FLASH */}
      {flash && (
        <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: 0.7, zIndex: 999, pointerEvents: "none", transition: "opacity 0.3s" }} />
      )}

      {/* TOP BAR */}
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0, zIndex: 40,
        display: "flex", alignItems: "center", gap: 10,
        padding: "10px 16px",
        background: "linear-gradient(to bottom, rgba(10,15,26,0.95), rgba(10,15,26,0))",
        pointerEvents: "none",
      }}>
        <Link href="/3d" style={{ pointerEvents: "auto", textDecoration: "none" }}>
          <button style={{
            display: "flex", alignItems: "center", gap: 6, padding: "6px 14px",
            background: "rgba(15,23,42,0.9)", border: "1px solid rgba(51,65,85,0.7)",
            borderRadius: 8, color: "#cbd5e1", fontSize: 11, fontWeight: 600, cursor: "pointer",
          }}>
            &larr; 3D Blueprint
          </button>
        </Link>

        <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: 4 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#22d3ee", boxShadow: "0 0 8px #22d3ee" }} />
          <span style={{ color: "#f1f5f9", fontWeight: 800, fontSize: 14, letterSpacing: "0.04em" }}>
            {data.houseType} &mdash; AR/VR Walkthrough
          </span>
          <span style={{ color: "#475569", fontSize: 11 }}>| {rooms.length} rooms &middot; {data.totalArea} sqft</span>
        </div>

        <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center", pointerEvents: "auto" }}>
          <FloorSelector floorList={floorList} selectedFloor={selectedFloor} onSelect={handleFloorSelect} />

          {[
            { id: "walk",  label: "Walk",  emoji: "🚶", title: "First-person walk (WASD)" },
            { id: "fly",   label: "Fly",   emoji: "🦅", title: "Free fly mode (WASD + Q/E)" },
            { id: "orbit", label: "Orbit", emoji: "🌐", title: "Orbit/inspect mode" },
          ].map(({ id, label, emoji, title }) => (
            <button key={id} title={title} onClick={() => setNavMode(id)} style={{
              padding: "6px 12px", borderRadius: 7, border: "1px solid",
              borderColor: navMode === id ? "#22d3ee" : "rgba(51,65,85,0.6)",
              background: navMode === id ? "rgba(34,211,238,0.15)" : "rgba(15,23,42,0.8)",
              color: navMode === id ? "#22d3ee" : "#94a3b8",
              fontSize: 11, fontWeight: 700, cursor: "pointer", transition: "all 0.2s",
            }}>
              {emoji} {label}
            </button>
          ))}

          <button onClick={() => setTimeOfDay(t => t === "day" ? "night" : "day")} style={{
            padding: "6px 12px", borderRadius: 7,
            background: "rgba(15,23,42,0.8)", border: "1px solid rgba(51,65,85,0.6)",
            color: "#94a3b8", fontSize: 11, cursor: "pointer",
          }}>
            {timeOfDay === "day" ? "🌙 Night" : "☀️ Day"}
          </button>

          <button onClick={takeShot} style={{
            padding: "6px 12px", borderRadius: 7,
            background: "rgba(15,23,42,0.8)", border: "1px solid rgba(51,65,85,0.6)",
            color: "#94a3b8", fontSize: 11, cursor: "pointer",
          }}>
            📸 Photo
          </button>

          <button
            onClick={() => { window.location.href = "/cost"; }}
            style={{
              padding: "6px 14px", borderRadius: 7,
              background: "rgba(96,165,250,0.15)",
              border: "1px solid rgba(96,165,250,0.45)",
              color: "#60a5fa", fontSize: 11, fontWeight: 700,
              cursor: "pointer", transition: "all 0.2s",
              display: "flex", alignItems: "center", gap: 5,
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = "rgba(96,165,250,0.28)";
              e.currentTarget.style.borderColor = "rgba(96,165,250,0.75)";
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = "rgba(96,165,250,0.15)";
              e.currentTarget.style.borderColor = "rgba(96,165,250,0.45)";
            }}
          >
            💰 Cost Estimate
          </button>
        </div>
      </div>

      {/* POINTER LOCK NOTICE */}
      {(navMode === "walk" || navMode === "fly") && !isLocked && (
        <div style={{
          position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)",
          zIndex: 35, pointerEvents: "none", textAlign: "center",
        }}>
          <div style={{
            background: "rgba(15,23,42,0.88)", border: "1.5px solid rgba(34,211,238,0.35)",
            borderRadius: 14, padding: "18px 32px", backdropFilter: "blur(12px)",
          }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>🖱️</div>
            <div style={{ color: "#f1f5f9", fontWeight: 800, fontSize: 15, marginBottom: 4 }}>
              Click to enter {navMode} mode
            </div>
            <div style={{ color: "#64748b", fontSize: 11 }}>
              Press ESC to exit &middot; Use WASD to move
            </div>
          </div>
        </div>
      )}

      {/* HUD */}
      {(navMode === "walk" || navMode === "fly") && isLocked && <CrosshairOverlay />}
      {showCompass && <CompassWidget yaw={playerPos.yaw} />}
      {showMiniMap && <MiniMap rooms={visibleRooms} playerPos={playerPos} currentRoom={currentRoom} />}
      {showTeleport && (
        <TeleportPanel rooms={visibleRooms} onTeleport={handleTeleport} currentRoom={currentRoom} />
      )}
      {showControls && navMode !== "orbit" && <ControlsHelp mode={navMode} />}
      <RoomInfoHUD room={currentRoom} />

      {/* TOGGLE BAR */}
      <div style={{
        position: "absolute", top: 60, right: 16, zIndex: 30,
        display: "flex", gap: 6,
      }}>
        {[
          { label: "Map", state: showMiniMap, toggle: () => setShowMiniMap(v => !v) },
          { label: "Teleport", state: showTeleport, toggle: () => setShowTeleport(v => !v) },
          { label: "Compass", state: showCompass, toggle: () => setShowCompass(v => !v) },
          { label: "Help", state: showControls, toggle: () => setShowControls(v => !v) },
        ].map(({ label, state, toggle }) => (
          <button key={label} onClick={toggle} style={{
            padding: "5px 10px", borderRadius: 6, border: "1px solid",
            borderColor: state ? "rgba(34,211,238,0.5)" : "rgba(51,65,85,0.5)",
            background: state ? "rgba(34,211,238,0.12)" : "rgba(15,23,42,0.7)",
            color: state ? "#22d3ee" : "#64748b",
            fontSize: 9, fontWeight: 700, cursor: "pointer",
          }}>
            {label}
          </button>
        ))}
      </div>

      {/* 3D CANVAS */}
      <Canvas
        shadows
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        onCreated={({ gl }) => { glDomRef.current = gl.domElement; }}
        camera={
          navMode === "orbit"
            ? { position: [orbitDist, orbitDist * 0.7, orbitDist], fov: 50 }
            : { position: [0, CAMERA_HEIGHT, 8], fov: 75 }
        }
        style={{ position: "absolute", inset: 0 }}
      >
        <SceneEnvironment timeOfDay={timeOfDay} />

        {visibleRooms.map(room => (
          <WalkthroughRoom
            key={room.id}
            room={room}
            isCurrentRoom={currentRoom?.id === room.id}
            wallHeight={2.8}
          />
        ))}

        {navMode !== "orbit" && teleportMarkers.map(({ room, position }) => (
          <TeleportTarget
            key={room.id}
            position={position}
            active={currentRoom?.id === room.id}
          />
        ))}

        {(navMode === "walk" || navMode === "fly") && (
          <FirstPersonController
            rooms={visibleRooms}
            mode={navMode}
            onRoomChange={setCurrentRoom}
            onPositionChange={setPlayerPos}
            enabled={true}
            teleportTarget={teleportTarget}
          />
        )}

        {navMode === "orbit" && (
          <>
            <OrbitCameraReset target={teleportTarget || { x: 0, y: 0, z: 0 }} />
            <OrbitControls
              ref={orbitRef}
              makeDefault
              target={[0, orbitTargetY, 0]}
              minDistance={3}
              maxDistance={Math.max(60, builtHeight * 8)}
              maxPolarAngle={Math.PI / 2 - 0.02}
              enableDamping
              dampingFactor={0.07}
            />
          </>
        )}
      </Canvas>
    </div>
  );
}
