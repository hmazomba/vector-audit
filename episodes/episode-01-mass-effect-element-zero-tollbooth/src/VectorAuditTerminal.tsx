import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Edges } from "@react-three/drei";
import * as THREE from "three";
import captionData from "./captions.json";

const COLOR = {
  void: "#070D0A",
  phosphor: "#16E06B",
  slate: "#D2DCE2",
  scarcity: "#FF5E1A",
  text: "#E2F7EB",
  grid: "#0C2417",
};

const FPS = 30;
const SHOT_LENGTH = 90;
const RING_EASE = Easing.bezier(0.22, 1, 0.36, 1);
const OPENING_HOOK = "EEZO IS MINEABLE. RELAYS AREN'T.";

type Vec3 = [number, number, number];
type Shot = {
  beat: string;
  headline: string;
  subline: string;
  metric: string;
  cameraFrom: Vec3;
  cameraTo: Vec3;
  fov: [number, number];
  yaw: number;
};

// Each 90-frame scene has its own explicit camera interpolation and ledger state.
// The opening and final camera poses match so the episode loops cleanly.
const SHOTS: Shot[] = [
  { beat: "HOOK", headline: OPENING_HOOK, subline: "WHY CAN'T ANY SPECIES BUILD ONE?", metric: "INPUT: EEZO   /   BOTTLENECK: RELAY ENGINEERING", cameraFrom: [0, 0.04, 9.8], cameraTo: [0.035, 0.02, 9.76], fov: [40, 40.3], yaw: 0 },
  { beat: "SETUP", headline: "A DEPOSIT ISN'T A NETWORK.", subline: "MINING THE INPUT DOESN'T COPY THE SHORTCUT.", metric: "CREDITS = EXCHANGE   /   EEZO = CAPABILITY", cameraFrom: [-0.05, 0.05, 9.9], cameraTo: [-0.015, 0.04, 9.86], fov: [40.4, 40.7], yaw: 0.08 },
  { beat: "METRIC", headline: "THE INPUT IS RARE.", subline: "ELEMENT ZERO: EEZO", metric: "SCARCITY INDEX   /   NATURALLY RARE", cameraFrom: [0.02, 0.12, 9.95], cameraTo: [0.05, 0.1, 9.91], fov: [40.5, 40.8], yaw: 0.16 },
  { beat: "METRIC", headline: "SUPERNOVA ENERGY LEAVES DEPOSITS.", subline: "SOLID MATTER + STELLAR VIOLENCE", metric: "ORIGIN   /   GEOLOGICALLY CONSTRAINED", cameraFrom: [-0.08, 0.04, 10], cameraTo: [-0.04, 0.02, 9.96], fov: [41, 41.3], yaw: 0.24 },
  { beat: "METRIC", headline: "CURRENT CHANGES MASS.", subline: "EEZO MAKES THE MASS EFFECT POSSIBLE.", metric: "PROPERTY   /   MASS UP OR DOWN", cameraFrom: [0.08, -0.02, 10.05], cameraTo: [0.045, -0.03, 10.01], fov: [40.8, 41.1], yaw: 0.32 },
  { beat: "METRIC", headline: "DRIVE CORES TURN IT INTO FTL.", subline: "A RARE INPUT BECOMES SHIP CAPABILITY.", metric: "APPLICATION   /   MASS-EFFECT DRIVE CORES", cameraFrom: [0, -0.08, 9.9], cameraTo: [0.025, -0.06, 9.86], fov: [40.6, 40.9], yaw: 0.4 },
  { beat: "METRIC", headline: "BIOTICS USE EEZO TOO.", subline: "THE MATERIAL HAS MORE THAN ONE BUYER.", metric: "APPLICATION   /   BIO-AMPS + BIOTICS", cameraFrom: [-0.07, 0.06, 10], cameraTo: [-0.035, 0.04, 9.96], fov: [41, 41.2], yaw: 0.48 },
  { beat: "METRIC", headline: "REFINING TURNS ORE INTO POWER.", subline: "SCARCITY FLOWS INTO TECHNOLOGY.", metric: "VALUE PATH   /   EEZO → CAPABILITY", cameraFrom: [0.07, 0.1, 10.1], cameraTo: [0.035, 0.08, 10.06], fov: [41.1, 41.4], yaw: 0.56 },
  { beat: "MECHANISM", headline: "RELAYS SHRINK THE JOURNEY.", subline: "DISTANT SYSTEMS CONNECT IN ONE JUMP.", metric: "NETWORK   /   INSTANTANEOUS RELAY TRANSIT", cameraFrom: [-0.09, 0, 10.1], cameraTo: [-0.055, 0.02, 10.06], fov: [41.2, 41.5], yaw: 0.64 },
  { beat: "MECHANISM", headline: "ORDINARY FTL TAKES LONGER.", subline: "THE RELAY ADVANTAGE IS TIME AND REACH.", metric: "COMPARISON   /   YEARS → RELAY JUMP", cameraFrom: [0.09, 0.02, 10.15], cameraTo: [0.055, 0.04, 10.11], fov: [41.4, 41.7], yaw: 0.72 },
  { beat: "MECHANISM", headline: "THE REAPERS BUILT THE NETWORK.", subline: "THE DESIGN IS OLDER THAN THE CITADEL ORDER.", metric: "ORIGIN   /   ANCIENT INFRASTRUCTURE", cameraFrom: [0.02, -0.02, 10.2], cameraTo: [-0.015, 0, 10.16], fov: [41.5, 41.8], yaw: 0.8 },
  { beat: "MECHANISM", headline: "MODERN SPECIES CAN OPERATE IT.", subline: "OPERATION DOES NOT MEAN REPRODUCTION.", metric: "ACCESS   /   TECHNOLOGY GAP", cameraFrom: [-0.1, 0.08, 10.15], cameraTo: [-0.065, 0.06, 10.11], fov: [41.4, 41.7], yaw: 0.88 },
  { beat: "MECHANISM", headline: "MORE EEZO CAN'T BUILD A RELAY.", subline: "RAW INPUT DOESN'T REPLACE LOST ENGINEERING.", metric: "BOTTLENECK   /   REPLICABILITY = ZERO", cameraFrom: [0.1, 0.08, 10.1], cameraTo: [0.065, 0.06, 10.06], fov: [41.2, 41.5], yaw: 0.96 },
  { beat: "MECHANISM", headline: "NOBODY PAYS A FARE.", subline: "THERE IS NO LITERAL RELAY TOLL.", metric: "CORRECTION   /   NO PER-JUMP FEE", cameraFrom: [0, 0.14, 10], cameraTo: [-0.025, 0.12, 9.96], fov: [41, 41.3], yaw: 1.04 },
  { beat: "MECHANISM", headline: "THE TOLL IS DEPENDENCE.", subline: "AN INHERITED SHORTCUT CANNOT BE BOUGHT.", metric: "TOLLBOOTH   /   STRATEGIC METAPHOR", cameraFrom: [-0.06, -0.04, 9.95], cameraTo: [-0.025, -0.02, 9.91], fov: [40.7, 41], yaw: 1.12 },
  { beat: "MECHANISM", headline: "INFRASTRUCTURE IS THE CAP.", subline: "EEZO IS SCARCE. RELAY ENGINEERING IS SCARCER.", metric: "SCARCITY   /   INPUT + FIXED NETWORK", cameraFrom: [0.06, -0.02, 9.9], cameraTo: [0.025, 0, 9.86], fov: [40.5, 40.8], yaw: 1.2 },
  { beat: "PAYOFF", headline: "CREDITS STILL BUY GOODS.", subline: "THEY DON'T BUY A NEW RELAY DESIGN.", metric: "LEDGER   /   CREDITS = REAL CURRENCY", cameraFrom: [0.08, 0.04, 9.85], cameraTo: [0.045, 0.02, 9.81], fov: [40.4, 40.7], yaw: 1.28 },
  { beat: "PAYOFF", headline: "EEZO BUYS CAPABILITY.", subline: "RARE MATERIAL BECOMES USEFUL TECHNOLOGY.", metric: "VALUE   /   REFINED EEZO", cameraFrom: [-0.08, 0.04, 9.85], cameraTo: [-0.045, 0.02, 9.81], fov: [40.4, 40.7], yaw: 1.36 },
  { beat: "PAYOFF", headline: "RELAYS BUY REACH.", subline: "THE NETWORK IS THE GALAXY'S SHORTCUT.", metric: "REACH   /   IRREPLACEABLE INFRASTRUCTURE", cameraFrom: [0.04, 0.08, 9.82], cameraTo: [0.015, 0.05, 9.8], fov: [40.3, 40.5], yaw: 1.44 },
  { beat: "LOOP / CTA", headline: OPENING_HOOK, subline: "RE-RUN THE AUDIT.", metric: "EEZO → CAPABILITY   /   RELAYS → REACH", cameraFrom: [0, 0.04, 9.8], cameraTo: [0, 0.04, 9.8], fov: [40, 40], yaw: 0 },
];

type CaptionPage = { text: string; startMs: number; endMs: number; wordCount: number };
const CAPTIONS = (captionData as { pages: CaptionPage[] }).pages;

const Ring: React.FC<{
  frame: number;
  radius: number;
  tube: number;
  tilt: Vec3;
  direction: 1 | -1;
  revolutionsPerMinute: number;
  phase: number;
  pinch: number;
}> = ({ frame, radius, tube, tilt, direction, revolutionsPerMinute, phase, pinch }) => {
  const seconds = frame / FPS;
  const angle = direction * (Math.PI * 2 * revolutionsPerMinute * seconds) / 60 + phase;

  return (
    <group rotation={tilt} scale={pinch}>
      <group rotation={[0, 0, angle]}>
        <mesh>
          <torusGeometry args={[radius, tube, 8, 72]} />
          <meshBasicMaterial
            color={COLOR.void}
            polygonOffset
            polygonOffsetFactor={1}
          />
          <Edges threshold={15} color={COLOR.phosphor} />
        </mesh>
      </group>
    </group>
  );
};

const TransitPackets: React.FC<{ frame: number }> = ({ frame }) => {
  const count = 10;
  const geometry = useMemo(() => new THREE.BoxGeometry(0.07, 0.07, 0.07), []);
  // The neutral base lets per-instance colors resolve to the locked green/orange palette.
  const material = useMemo(() => new THREE.MeshBasicMaterial(), []);
  const t = frame / FPS;
  const frameNoise = (random("vector-audit-" + frame) - 0.5) * 0.005;

  return (
    <instancedMesh
      args={[geometry, material, count]}
      onUpdate={(mesh) => {
        const dummy = new THREE.Object3D();
        for (let index = 0; index < count; index++) {
          const phase = (index / count) * Math.PI * 2;
          const alongAxis = Math.sin((Math.PI * 2 * 7 * t) / 60 + phase) * 1.22;
          const lane = index % 2 === 0 ? 1 : -1;
          dummy.position.set(lane * 0.08 + frameNoise, alongAxis, 0.14 * lane);
          dummy.rotation.set(0, 0, phase + (Math.PI * 2 * 4 * t) / 60);
          const size = 0.9 + random("vector-audit-packet-" + index) * 0.2;
          dummy.scale.setScalar(size);
          dummy.updateMatrix();
          mesh.setMatrixAt(index, dummy.matrix);
          mesh.setColorAt(index, new THREE.Color(index % 3 === 0 ? COLOR.scarcity : COLOR.phosphor));
        }
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }}
    />
  );
};

const cameraEuler = (position: Vec3): Vec3 => {
  const look = new THREE.Matrix4().lookAt(
    new THREE.Vector3(...position),
    new THREE.Vector3(0, 0.22, 0),
    new THREE.Vector3(0, 1, 0),
  );
  const quaternion = new THREE.Quaternion().setFromRotationMatrix(look);
  const euler = new THREE.Euler().setFromQuaternion(quaternion, "YXZ");
  return [euler.x, euler.y, euler.z];
};

export const VectorAuditTerminal: React.FC<{
  universeCode: string;
  hookHeadline: string;
  title: string;
}> = ({ universeCode, hookHeadline, title }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const shotIndex = Math.min(Math.floor(frame / SHOT_LENGTH), SHOTS.length - 1);
  const shot = SHOTS[shotIndex];
  const localFrame = frame - shotIndex * SHOT_LENGTH;
  const seconds = frame / fps;
  const pinch = 1 - 0.015 * (0.5 + 0.5 * Math.sin((Math.PI * 2 * seconds) / 6));
  const corePulse = 1 + 0.015 * Math.sin((Math.PI * 2 * seconds) / 6);
  const enter = interpolate(frame, [0, 9], [0.985, 1], {
    extrapolateRight: "clamp",
    easing: RING_EASE,
  });

  const cameraPosition: Vec3 = [
    interpolate(localFrame, [0, SHOT_LENGTH], [shot.cameraFrom[0], shot.cameraTo[0]], { extrapolateRight: "clamp", easing: RING_EASE }),
    interpolate(localFrame, [0, SHOT_LENGTH], [shot.cameraFrom[1], shot.cameraTo[1]], { extrapolateRight: "clamp", easing: RING_EASE }),
    interpolate(localFrame, [0, SHOT_LENGTH], [shot.cameraFrom[2], shot.cameraTo[2]], { extrapolateRight: "clamp", easing: RING_EASE }),
  ];
  const cameraRotation = cameraEuler(cameraPosition);
  const fov = interpolate(localFrame, [0, SHOT_LENGTH], shot.fov, { extrapolateRight: "clamp", easing: RING_EASE });
  const activePage = CAPTIONS.find((cue) => {
    const now = (frame * 1000) / fps;
    return now >= cue.startMs && now < cue.endMs;
  });
  const captionText = activePage?.text?.trim() ?? "";
  const ledgerHeadline = shotIndex === 0 ? hookHeadline.toUpperCase() : shot.headline;
  const episodeTitle = title.split("—").pop()?.trim().toUpperCase() ?? title.toUpperCase();
  const hudColor = shot.beat === "HOOK" || shot.beat === "LOOP / CTA" ? COLOR.scarcity : COLOR.phosphor;

  return (
    <AbsoluteFill style={{ backgroundColor: COLOR.void, fontFamily: "monospace", color: COLOR.text }}>
      {/* Frame-derived props invalidate the preview; avoid a second, continuous render loop. */}
      <ThreeCanvas width={width} height={height} frameloop="demand">
        <ambientLight intensity={0.25} />
        <pointLight position={[3, 4, 5]} intensity={1.25} color={COLOR.phosphor} />
        <perspectiveCamera position={cameraPosition} rotation={cameraRotation} fov={fov} near={0.1} far={100} />
        <gridHelper args={[24, 24, COLOR.phosphor, COLOR.grid]} position={[0, -2.2, 0]} />

        <group position={[0, 0.23, 0]} rotation={[0.08, shot.yaw, 0]} scale={enter}>
          {/* Nested gyroscopic rings: restrained counter-rotation and a 1.5% pinch. */}
          <Ring frame={frame} radius={0.88} tube={0.035} tilt={[0, 0, 0]} direction={1} revolutionsPerMinute={3} phase={0} pinch={pinch} />
          <Ring frame={frame} radius={1.12} tube={0.032} tilt={[Math.PI / 2.7, 0, 0]} direction={-1} revolutionsPerMinute={2} phase={0.35} pinch={pinch} />
          <Ring frame={frame} radius={1.36} tube={0.03} tilt={[0, Math.PI / 2.7, 0]} direction={1} revolutionsPerMinute={1} phase={0.7} pinch={pinch} />

          {/* Eezo core: bright enough to read at a glance, with a small pulse. */}
          <mesh scale={0.28 * corePulse}>
            <octahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color={COLOR.void} transparent opacity={0.12} depthWrite={false} polygonOffset polygonOffsetFactor={1} />
            <Edges threshold={15} color={COLOR.scarcity} />
          </mesh>
          <mesh scale={0.12 * corePulse}>
            <icosahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color={COLOR.scarcity} wireframe />
          </mesh>

          {/* Axial route vector and seeded data packets. */}
          <mesh position={[0, 0, -0.08]}>
            <cylinderGeometry args={[0.008, 0.008, 4.15, 6]} />
            <meshBasicMaterial color={COLOR.phosphor} transparent opacity={0.52} />
          </mesh>
          <TransitPackets frame={frame} />
        </group>
      </ThreeCanvas>

      <div style={{ position: "absolute", top: 246, left: 104, right: 104, padding: "18px 22px 20px", background: "rgba(210,220,226,0.08)", border: "1px solid rgba(22,224,107,0.45)", borderRadius: 4, boxSizing: "border-box" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: COLOR.phosphor, fontSize: 18, letterSpacing: "0.08em", marginBottom: 10 }}>
          <span>VECTOR-AUDIT // {universeCode}</span>
          <span>FRM_{String(frame).padStart(4, "0")}</span>
        </div>
        <div style={{ fontSize: 34, lineHeight: 1.12, fontWeight: 700, color: COLOR.text, maxWidth: 820 }}>{ledgerHeadline}</div>
        <div style={{ marginTop: 9, color: COLOR.slate, fontSize: 18, letterSpacing: "0.04em" }}>{shotIndex === 0 ? "WHY CAN'T ANY SPECIES BUILD ONE?" : shot.subline}</div>
        <div style={{ marginTop: 10, color: hudColor, fontSize: 15, letterSpacing: "0.08em" }}>{episodeTitle}  /  {shot.beat}  /  SHOT {String(shotIndex + 1).padStart(2, "0")}</div>
      </div>

      {captionText.length > 0 && (
        <div style={{ position: "absolute", bottom: 462, left: 116, right: 116, minHeight: 52, display: "flex", justifyContent: "center", alignItems: "center", color: COLOR.text, fontSize: 26, fontWeight: 700, letterSpacing: "0.03em", textAlign: "center", textShadow: `0 2px 0 ${COLOR.void}, 2px 0 0 ${COLOR.void}, -2px 0 0 ${COLOR.void}, 0 -2px 0 ${COLOR.void}` }}>
          {captionText}
        </div>
      )}

      <div style={{ position: "absolute", bottom: 392, left: 104, right: 104, padding: "12px 16px", minHeight: 60, boxSizing: "border-box", background: "rgba(210,220,226,0.06)", borderLeft: `3px solid ${COLOR.scarcity}`, color: COLOR.text }}>
        <div style={{ color: COLOR.slate, fontSize: 13, letterSpacing: "0.13em", marginBottom: 5 }}>SCARCITY INDEX</div>
        <div style={{ color: COLOR.scarcity, fontSize: 17, letterSpacing: "0.04em" }}>{shot.metric}</div>
      </div>

      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.24) 0px, rgba(0,0,0,0.24) 1px, transparent 1px, transparent 3px)" }} />

      {/* Clear safe bands hide the full-screen spatial grid beneath UI zones. */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 230, background: COLOR.void, pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 288, background: COLOR.void, pointerEvents: "none" }} />

      {[{ top: 230, left: 88 }, { top: 230, right: 88 }, { bottom: 304, left: 88 }, { bottom: 304, right: 88 }].map((position, index) => (
        <div key={index} style={{ position: "absolute", width: 16, height: 16, ...position, pointerEvents: "none" }}>
          <div style={{ position: "absolute", left: 7, top: 0, width: 2, height: 16, background: COLOR.phosphor, opacity: 0.5 }} />
          <div style={{ position: "absolute", left: 0, top: 7, width: 16, height: 2, background: COLOR.phosphor, opacity: 0.5 }} />
        </div>
      ))}

      <Audio src={staticFile("voiceover.mp3")} />
    </AbsoluteFill>
  );
};
