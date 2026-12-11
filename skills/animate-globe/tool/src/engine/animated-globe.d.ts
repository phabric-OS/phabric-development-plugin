/*! Types for Animated Globe 1.0.0 (animated-globe.js). tests/types.test.mjs keeps every `@section` interface in step
 * with the engine's DEFAULT_CONFIG and ENUMS: change both together. */

export type GradientId = 'theme' | 'golden' | 'dusk' | 'twilight' | 'aurora' | 'ember' | 'ice' | 'neon' | 'mono';
export type FontId = 'system-sans' | 'system-serif' | 'system-mono' | 'inter' | 'dm-sans' | 'manrope' | 'space-grotesk' | 'sora' | 'archivo' | 'bebas-neue' | 'playfair-display' | 'fraunces' | 'jetbrains-mono';
export type LandStyle = 'dots' | 'outline' | 'solid' | 'dotsOutline' | 'halftone' | 'hex' | 'hatch' | 'contour' | 'mesh';
export type KeyframeType = 'zoom' | 'position' | 'rotation' | 'flyTo' | 'rotationSpeed' | 'opacity' | 'light' | 'atmosphere' | 'flare' | 'landReveal' | 'draw' | 'landStyle' | 'theme' | 'arcs' | 'markers' | 'overlayBegin' | 'overlayPause' | 'overlayStop' | 'overlayFadeIn' | 'overlayFadeOut';
/** How a `draw` keyframe draws the globe. Its `from` and `to` hold `amount` (0 nothing drawn, 1 the finished design) and `style`. */
export type DrawStyle = 'line' | 'spiral' | 'stipple' | 'sweep' | 'poles' | 'ripple' | 'scatter';
export type Ease = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | 'spring';
/** A hex color such as "#00E5FF". */
export type Hex = string;

/** @section meta */
export interface GlobeMeta {
  name: string;
  savedAt: string;
}

/** @section globe */
export interface GlobeView {
  preview: boolean;
  scale: number;
  fit: 'cover' | 'contain';
  offsetX: number;
  offsetY: number;
  latitude: number;
  longitude: number;
  grid: boolean;
  gridWidth: number;
  backgroundTransparent: boolean;
  gridBack: number;
  backside: number;
}

/** @section container */
export interface GlobeContainer {
  width: 'responsive' | 'fixed';
  widthPx: number;
  height: 'responsive' | 'aspect' | 'fixed';
  aspect: number;
  heightPx: number;
  position: 'relative' | 'fixed';
  x: number;
  y: number;
  radius: number;
}

/** @section ocean */
export interface GlobeOcean {
  mode: 'solid' | 'glass' | 'clear';
  opacity: number;
  blur: number;
  edge: number;
}

/** @section interaction */
export interface GlobeInteraction {
  direction: 1 | -1;
  speed: number;
  smoothing: number;
  dragSpeed: number;
  onHover: 'rotate' | 'stop';
  drag: boolean;
}

/** @section land */
export interface GlobeLand {
  style: LandStyle;
  density: number;
  detail: number;
  dotSize: number;
  outline: boolean;
  outlineWidth: number;
  halftoneSource: 'view' | 'light';
  halftoneScale: number;
  hexGap: number;
  hatchAngle: number;
  lineWidth: number;
  contourRelief: number;
  fillMode: 'solid' | 'glass';
  glassOpacity: number;
  glassBlur: number;
}

/** @section markers */
export interface GlobeMarkers {
  show: boolean;
  count: number;
  source: 'cities' | 'random';
  size: number;
  pulse: boolean;
  seed: number;
}

/** @section arcs */
export interface GlobeArcs {
  enabled: boolean;
  count: number;
  speed: number;
  height: number;
  width: number;
  trail: number;
  path: number;
  endpoint: 'pulse' | 'dot' | 'none';
  source: 'markers' | 'cities';
  loop: boolean;
}

/** @section light */
export interface GlobeLight {
  enabled: boolean;
  mode: 'manual' | 'time';
  azimuth: number;
  elevation: number;
  intensity: number;
  ambient: number;
  softness: number;
  sheen: boolean;
  cityLights: boolean;
  now: boolean;
  date: string;
  clock: string;
  zone: string;
  animate: boolean;
  duration: number;
  direction: 1 | -1;
  loop: boolean;
  lock: boolean;
  colorMode: 'solid' | 'gradient';
  gradient: GradientId;
  shadowMode: 'flat' | 'gradient';
  shadowGradient: GradientId;
}

/** @section atmosphere */
export interface GlobeAtmosphere {
  enabled: boolean;
  intensity: number;
  thickness: number;
  softness: number;
  gradient: boolean;
  underGlow: boolean;
  respectSun: boolean;
}

/** How the Atmospheric Flare moves. `none` is still. */
export type FlareMotion = 'none' | 'flicker' | 'breathe' | 'solar' | 'aurora' | 'wind' | 'pulse';
/** @section flare */
export interface GlobeFlare {
  enabled: boolean;
  intensity: number;
  thickness: number;
  softness: number;
  gradient: boolean;
  underGlow: boolean;
  respectSun: boolean;
  motion: FlareMotion;
  speed: number;
  strength: number;
  detail: number;
  eruptions: number;
  eruptionSize: number;
  angle: number;
  seed: number;
}

/** @section colors */
export interface GlobeColors {
  background: Hex;
  ocean: Hex;
  dots: Hex;
  fill: Hex;
  outline: Hex;
  grid: Hex;
  markers: Hex;
  arcStart: Hex;
  arcEnd: Hex;
  glow: Hex;
  glowInner: Hex;
  light: Hex;
  cityLights: Hex;
  flare: Hex;
  flareInner: Hex;
}

/** @section overlays */
export interface GlobeOverlay {
  id?: string;
  type: 'text' | 'logo';
  name: string;
  visible: boolean;
  attach: 'screen' | 'ring' | 'surface';
  distance: number;
  angle: number;
  tilt: number;
  follow: 'globe' | 'custom' | 'none';
  spinSpeed: number;
  repeat: boolean;
  lat: number;
  lon: number;
  rotation: number;
  size: number;
  opacity: number;
  text: string;
  font: FontId;
  weight: number;
  italic: boolean;
  letterSpacing: number;
  lineHeight: number;
  align: 'left' | 'center' | 'right';
  case: 'none' | 'upper' | 'lower' | 'title';
  /** Cleaned SVG markup, for a logo. */
  svg: string;
  color: 'original' | 'mono' | 'fill';
  fill: { kind: 'solid' | 'theme' | 'gradient'; color: Hex; gradient: GradientId };
  outline: { preset: 'none' | 'thin' | 'bold' | 'double'; color: Hex };
  glow: { preset: 'none' | 'soft' | 'neon' | 'under'; color: Hex };
}

/** @section timeline.keyframes */
export interface GlobeKeyframe {
  id?: string;
  type: KeyframeType;
  at: number;
  dur: number;
  ease: Ease;
  target: string;
  group: '' | 'intro';
  from: Record<string, unknown> | null;
  to: Record<string, unknown> | null;
}

/** @section timeline */
export interface GlobeTimeline {
  enabled: boolean;
  play: 'once' | 'loop';
  delayPause: number;
  intro: string;
  keyframes: GlobeKeyframe[];
}

/** The whole design: what globe.config.json holds. create() and update() fill in anything left out. */
export interface GlobeConfig {
  version: 2;
  theme: string;
  meta: GlobeMeta;
  globe: GlobeView;
  container: GlobeContainer;
  ocean: GlobeOcean;
  interaction: GlobeInteraction;
  land: GlobeLand;
  markers: GlobeMarkers;
  arcs: GlobeArcs;
  light: GlobeLight;
  atmosphere: GlobeAtmosphere;
  flare: GlobeFlare;
  colors: GlobeColors;
  overlays: GlobeOverlay[];
  timeline: GlobeTimeline;
}

type DeepPartial<T> = { [K in keyof T]?: T[K] extends (infer U)[] ? DeepPartial<U>[] : T[K] extends object ? DeepPartial<T[K]> : T[K] };
/** Any part of a design. The engine fills in and clamps the rest. */
export type GlobeConfigInput = DeepPartial<GlobeConfig>;

export type LandTier = '110m' | '50m';
export interface GlobeStatus { state: 'loading' | 'ready' | 'error'; message: string; detail?: string }
export type TimelineState = 'idle' | 'playing' | 'paused' | 'waiting' | 'returning' | 'ended';
export interface TimelineProgress { state: TimelineState; t: number; duration: number }

export interface GlobeOptions {
  /** Load the coastline files from somewhere else (self-hosting, Content Security Policy). */
  landUrls?: Partial<Record<LandTier, string>>;
  /** Coastline TopoJSON that is already loaded, so nothing is fetched. */
  landData?: Partial<Record<LandTier, unknown>>;
  /** Base URL of self-hosted overlay fonts: files keep their names, e.g. `inter-600.woff2`. */
  fontUrls?: string;
  /** Overlay fonts that are already loaded: { key: dataUrl }. */
  fontData?: Record<string, string>;
  /** CSS touch-action of the canvas. Default "none": every touch drag turns the globe. Use "pan-y" in a scrolling page. */
  touchAction?: string;
  /** Highest device pixel ratio to render at. Default 2. */
  maxDpr?: number;
  /** aria-label of the canvas the engine creates. Default "Interactive globe". */
  label?: string;
  /** "none" leaves every size to the page instead of applying container.width/height to the element. */
  sizing?: 'none';
  /** "ignore" animates even for visitors who ask for reduced motion. */
  reducedMotion?: 'ignore';
  /** "manual": the timeline waits for globe.timeline.play(). */
  timeline?: 'manual';
  /** Given: you show loading and error messages yourself; otherwise the engine shows its own notice in the container. */
  onStatus?: (status: GlobeStatus) => void;
  onViewChange?: (latitude: number, longitude: number) => void;
  /** About ten times a second in time-of-day light mode. */
  onSun?: (sun: { ms: number; latitude: number; longitude: number }) => void;
  /** When the engine changes its own config, e.g. when a one-off day animation ends. */
  onChange?: (patch: GlobeConfigInput) => void;
  onTimeline?: (progress: TimelineProgress) => void;
}

export interface GlobeTimelineControl {
  play(): void;
  pause(): void;
  seek(seconds: number): void;
  restart(): void;
  state(): TimelineProgress;
}

export interface GlobeInstance {
  readonly canvas: HTMLCanvasElement;
  /** Present when the design has a timeline and the timeline module is in the file. */
  readonly timeline?: GlobeTimelineControl;
  /** Merges a partial config. transition (ms) eases color changes; replace: true swaps in a whole config. */
  update(patch: GlobeConfigInput, options?: { transition?: number; replace?: boolean }): GlobeInstance;
  /** The config as designed: never a mid-animation state. */
  getConfig(): GlobeConfig;
  getView(): { latitude: number; longitude: number };
  getSun(): { ms: number; latitude: number; longitude: number };
  getStats(): Record<string, unknown>;
  /** Keeps the globe clear of UI that overlaps the canvas, in CSS pixels. */
  setInset(inset: { top?: number; right?: number; bottom?: number; left?: number }, animate?: boolean): GlobeInstance;
  setOptions(options: { touchAction?: string; forceMotion?: boolean }): GlobeInstance;
  pause(): GlobeInstance;
  resume(): GlobeInstance;
  /** Loads the coastline again after an error. */
  retry(): GlobeInstance;
  snapshot(callback: (blob: Blob | null) => void, type?: string): void;
  /** Stops everything; removes the canvas the engine created, with its WebGL context. */
  destroy(): void;
}

export interface AnimatedGlobeStatic {
  readonly version: string;
  create(container: HTMLElement | HTMLCanvasElement, config?: GlobeConfigInput, options?: GlobeOptions): GlobeInstance;
  /** A full, clamped config from any input. notes collects what was changed. */
  sanitize(config: unknown, notes?: string[]): GlobeConfig;
  modules(): string[];
  readonly DEFAULT_CONFIG: GlobeConfig;
  /** [min, max, step] for every number, by path such as "globe.scale". */
  readonly RANGES: Readonly<Record<string, readonly [number, number, number]>>;
  /** Allowed values, by path such as "land.style". */
  readonly ENUMS: Readonly<Record<string, readonly (string | number)[]>>;
  readonly LAND_URLS: Readonly<Record<LandTier, string>>;
  readonly GRADIENTS: readonly { id: string; name: string; stops: readonly Hex[] }[];
}

// The engine is a plain script: importing it for its side effect sets window.AnimatedGlobe (and module.exports under
// CommonJS). It has no ES default export, so read it from window.
declare global {
  interface Window { AnimatedGlobe: AnimatedGlobeStatic }
}
