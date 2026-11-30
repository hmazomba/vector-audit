import React from "react";
import { Composition } from "remotion";
import { VectorAuditTerminal } from "./VectorAuditTerminal";

// EPISODE 01 // MASS EFFECT — The Element Zero Tollbooth
// Locked vector-audit shell; per-episode differentiation is procedural geometry grammar only.

const FPS = 30;
const WIDTH = 1080;
const HEIGHT = 1920;
const DURATION_SEC = 60; // 30-60s; this episode = 60s
const DURATION_IN_FRAMES = FPS * DURATION_SEC;

const defaultProps = {
  universeCode: "MASS EFFECT",
  hookHeadline: "EEZO IS MINEABLE. RELAYS AREN'T.",
  title: "EPISODE 01 // MASS EFFECT — The Element Zero Tollbooth",
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="VectorAudit"
        component={VectorAuditTerminal}
        fps={FPS}
        durationInFrames={DURATION_IN_FRAMES}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={defaultProps}
      />
    </>
  );
};
