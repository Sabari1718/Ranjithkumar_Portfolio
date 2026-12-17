"use client";

import { Suspense, useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";

export type ArtworkPlane = { slug: string; src: string; tone: string; contain: boolean };

const vert = /* glsl */ `
  uniform float uVelocity;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    // the sheet bows while the gallery moves
    p.y *= 1.0 - sin(uv.x * 3.14159) * abs(uVelocity) * 0.07;
    p.x += sin(uv.y * 3.14159) * uVelocity * 0.05;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

/**
 * The artwork, displaced: a ripple that spreads from the pointer while it moves, and a
 * slight colour split while the gallery travels. At rest every pixel is the original.
 */
const frag = /* glsl */ `
  precision highp float;
  uniform sampler2D uMap;
  uniform vec2 uPlane;
  uniform vec2 uImage;
  uniform vec2 uMouse;
  uniform float uForce;
  uniform float uVelocity;
  uniform float uTime;
  uniform float uContain;
  uniform vec3 uTone;
  varying vec2 vUv;

  vec3 artwork(vec2 uv) {
    float plane = uPlane.x / uPlane.y;
    float img = uImage.x / uImage.y;
    vec2 fit = plane > img ? vec2(1.0, img / plane) : vec2(plane / img, 1.0);
    if (uContain > 0.5) fit = (plane > img ? vec2(plane / img, 1.0) : vec2(1.0, img / plane)) / 0.86;
    vec2 st = (uv - 0.5) * fit + 0.5;
    vec4 t = texture2D(uMap, st);
    vec2 inside = step(vec2(0.0), st) * step(st, vec2(1.0));
    return mix(uTone, t.rgb, t.a * inside.x * inside.y);
  }

  void main() {
    vec2 ratio = vec2(uPlane.x / uPlane.y, 1.0);
    vec2 d = (vUv - uMouse) * ratio;
    float dist = length(d);
    float ring = sin(dist * 34.0 - uTime * 7.0) * exp(-dist * 6.0) * uForce;
    vec2 uv = vUv - normalize(d + 1e-5) / ratio * ring * 0.022;
    float split = uVelocity * 0.006;
    vec3 c = artwork(uv);
    c.r = artwork(uv + vec2(split, 0.0)).r;
    c.b = artwork(uv - vec2(split, 0.0)).b;
    gl_FragColor = vec4(c, 1.0);
  }
`;

function Plane({ art, stage }: { art: ArtworkPlane; stage: RefObject<HTMLElement | null> }) {
  const texture = useTexture(art.src);
  const mesh = useRef<THREE.Mesh>(null);
  const material = useRef<THREE.ShaderMaterial>(null);
  const canvas = useThree((s) => s.gl.domElement);
  const frame = useRef<HTMLElement | null>(null);
  const mouse = useRef({ x: 0.5, y: 0.5, force: 0 });
  const lastX = useRef<number | null>(null);

  const uniforms = useMemo(() => {
    const img = texture.image as { width: number; height: number };
    const n = parseInt(art.tone.slice(1), 16);
    return {
      uMap: { value: texture },
      uPlane: { value: new THREE.Vector2(1, 1) },
      uImage: { value: new THREE.Vector2(img.width, img.height) },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uForce: { value: 0 },
      uVelocity: { value: 0 },
      uTime: { value: 0 },
      uContain: { value: art.contain ? 1 : 0 },
      // raw sRGB values: the canvas does no colour conversion
      uTone: { value: new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255) },
    };
  }, [texture, art]);

  useEffect(() => {
    const el = stage.current?.querySelector<HTMLElement>(`[data-gl-art="${art.slug}"]`) ?? null;
    frame.current = el;
    if (!el) return;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      mouse.current.x = (e.clientX - r.left) / r.width;
      mouse.current.y = 1 - (e.clientY - r.top) / r.height;
      mouse.current.force = Math.min(1, mouse.current.force + Math.hypot(e.movementX, e.movementY) * 0.02);
    };
    el.addEventListener("pointermove", onMove, { passive: true });
    return () => el.removeEventListener("pointermove", onMove);
  }, [art.slug, stage]);

  useFrame((_, delta) => {
    const u = material.current?.uniforms;
    if (!frame.current || !mesh.current || !u) return;
    const r = frame.current.getBoundingClientRect();
    const c = canvas.getBoundingClientRect();
    mesh.current.visible = r.right > c.left && r.left < c.right;
    mesh.current.position.set(r.left + r.width / 2 - c.left - c.width / 2, c.top + c.height / 2 - r.top - r.height / 2, 0);
    mesh.current.scale.set(r.width, r.height, 1);
    const dt = Math.min(delta, 0.1);
    const speed = lastX.current === null ? 0 : (r.left - lastX.current) / Math.max(dt, 0.004) / 2600;
    lastX.current = r.left;
    u.uVelocity.value += (THREE.MathUtils.clamp(speed, -1, 1) - u.uVelocity.value) * (1 - Math.exp(-dt * 8));
    if (Math.abs(u.uVelocity.value) < 0.001) u.uVelocity.value = 0;
    mouse.current.force *= Math.exp(-dt * 2.2);
    u.uForce.value += (mouse.current.force - u.uForce.value) * (1 - Math.exp(-dt * 9));
    u.uMouse.value.set(mouse.current.x, mouse.current.y);
    u.uPlane.value.set(r.width, r.height);
    u.uTime.value += dt;
  });

  return (
    <mesh ref={mesh} frustumCulled={false}>
      <planeGeometry args={[1, 1, 24, 24]} />
      <shaderMaterial ref={material} vertexShader={vert} fragmentShader={frag} uniforms={uniforms} depthTest={false} />
    </mesh>
  );
}

function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    // two frames: the planes have been drawn before the images underneath are hidden
    let id = requestAnimationFrame(() => (id = requestAnimationFrame(onReady)));
    return () => cancelAnimationFrame(id);
  }, [onReady]);
  return null;
}

/**
 * One canvas over the whole gallery. Each plane follows the DOM frame of its artwork
 * ([data-gl-art]), so layout, links and focus stay in the DOM.
 */
export default function ArtworkCanvas({ art, stage, active, onReady }: { art: ArtworkPlane[]; stage: RefObject<HTMLElement | null>; active: boolean; onReady: () => void }) {
  return (
    <Canvas orthographic flat linear dpr={[1, 1.5]} frameloop={active ? "always" : "never"} camera={{ position: [0, 0, 10], zoom: 1 }} gl={{ antialias: true, alpha: true }} style={{ pointerEvents: "none" }}>
      <Suspense fallback={null}>
        {art.map((a) => (
          <Plane key={a.slug} art={a} stage={stage} />
        ))}
        <Ready onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
