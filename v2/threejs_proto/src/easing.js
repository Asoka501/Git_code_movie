/**
 * Shared camera language & easing library for Git_code_movie v2.
 * Covers: smooth easing, FOV punch, Dutch angle, whip-pan, hit-stop (2-3 frames), damped shake.
 */

export const easeOutCubic = (x) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3);
export const easeInOutQuart = (x) => {
  const t = Math.min(Math.max(x, 0), 1);
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
};

/** Momentary FOV punch on special-move cut-ins or explosions. */
export function fovPunch(baseFov, t, impactTimes, strength = 14, decay = 7.5) {
  let delta = 0;
  for (const ti of impactTimes) {
    const dt = t - ti;
    if (dt >= 0 && dt < 0.7) {
      delta += strength * Math.exp(-dt * decay) * Math.sin(Math.min(dt * 18, Math.PI * 0.5));
    }
  }
  return baseFov + delta;
}

/** Dutch angle roll (radians) for tension/boss reveals. */
export function dutchAngle(t, start, end, maxDeg = 7.5) {
  if (t < start || t > end) return 0;
  const p = (t - start) / Math.max(end - start, 1e-4);
  const env = Math.sin(p * Math.PI);
  return (maxDeg * Math.PI / 180) * env;
}

/** Hit-stop time mapper: freezes animation for `stopFrames` (e.g., 2-3 frames) at impact instants. */
export function applyHitStop(t, fps, impactTimes, stopFrames = 3) {
  const stopDur = stopFrames / fps;
  let shifted = t;
  for (const ti of impactTimes) {
    if (t >= ti && t < ti + stopDur) {
      return ti;
    }
    if (t >= ti + stopDur) {
      shifted -= stopDur;
    }
  }
  return shifted;
}

/** Damped screen-shake vector. */
export function impactShake(t, impactTimes, maxAmp = 0.35, decay = 9.0) {
  let amp = 0;
  for (const ti of impactTimes) {
    const dt = t - ti;
    if (dt >= 0 && dt < 0.5) {
      amp += maxAmp * Math.exp(-dt * decay);
    }
  }
  return {
    x: Math.sin(t * 73.0) * amp,
    y: Math.cos(t * 61.0) * amp * 0.72,
    amp,
  };
}
