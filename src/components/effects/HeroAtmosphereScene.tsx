"use client";

import { useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";

/** Pointer over the hero, -1..1 from the centre (y down). */
export type Pointer = { x: number; y: number };

const vert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * A dark studio backdrop: slate haze that folds slowly, and one key light that follows
 * the pointer and picks out the folds. Lime appears only where that light is strongest.
 * The output is dithered, so the dark gradients do not band.
 */
const frag = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform float uAspect;
  uniform vec2 uPointer;
  varying vec2 vUv;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < OCT; i++) {
      v += a * vnoise(p);
      p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
    float t = uTime * 0.03;
    vec2 sp = p * 1.3 - uPointer * 0.04;
    vec2 q = vec2(fbm(sp + t), fbm(sp + vec2(5.2, 1.3) - t));
    float haze = fbm(sp + 2.6 * q + t * 0.6);

    vec2 key = vec2(uPointer.x * 0.34 * uAspect, 0.08 + uPointer.y * 0.22);
    float light = exp(-dot(p - key, p - key) * 3.2);

    vec3 col = vec3(0.0667, 0.0784, 0.0941); // #111418
    col += vec3(0.085, 0.1, 0.12) * smoothstep(0.3, 0.85, haze) * (0.25 + light);
    col += vec3(0.776, 0.957, 0.196) * light * smoothstep(0.5, 0.95, haze) * 0.11;
    // the edges return to the page colour
    col = mix(vec3(0.0667, 0.0784, 0.0941), col, smoothstep(0.62, 0.2, abs(vUv.y - 0.5)));
    col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * 0.012;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const dustVert = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform float uDpr;
  uniform vec2 uPointer;
  varying float vAlpha;
  varying float vLime;
  void main() {
    vec3 p = position;
    p.y = mod(p.y + uTime * (0.01 + aSeed * 0.025) + 1.5, 3.0) - 1.5;
    p.x += sin(uTime * 0.15 + aSeed * 23.0) * 0.06;
    p.xy += uPointer * vec2(-0.1, -0.06) * (p.z + 1.2); // nearer motes move more
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (2.0 + aSeed * 5.0) * uDpr * (2.4 / -mv.z);
    vLime = step(0.93, aSeed);
    vAlpha = (0.12 + 0.3 * fract(aSeed * 7.3) + vLime * 0.45) * smoothstep(1.5, 1.0, abs(p.y));
  }
`;
const dustFrag = /* glsl */ `
  precision highp float;
  varying float vAlpha;
  varying float vLime;
  void main() {
    float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
    vec3 c = mix(vec3(0.925, 0.937, 0.953), vec3(0.776, 0.957, 0.196), vLime);
    gl_FragColor = vec4(c, a * a * vAlpha);
  }
`;

function Scene({ pointer, high }: { pointer: RefObject<Pointer>; high: boolean }) {
  const backdrop = useRef<THREE.ShaderMaterial>(null);
  const dust = useRef<THREE.ShaderMaterial>(null);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);

  const backdropUniforms = useMemo(() => ({ uTime: { value: 0 }, uAspect: { value: 1 }, uPointer: { value: new THREE.Vector2() } }), []);
  const dustUniforms = useMemo(() => ({ uTime: { value: 0 }, uDpr: { value: 1 }, uPointer: { value: new THREE.Vector2() } }), []);
  const [position, seed] = useMemo(() => {
    const count = high ? 150 : 50;
    let s = 7; // a fixed seed: the same dust on every visit
    const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    const pos = new Float32Array(count * 3);
    const sd = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos.set([(rnd() * 2 - 1) * 3, (rnd() * 2 - 1) * 1.5, rnd() * 2 - 1], i * 3);
      sd[i] = rnd();
    }
    return [pos, sd];
  }, [high]);

  useFrame((_, delta) => {
    const b = backdrop.current?.uniforms;
    const d = dust.current?.uniforms;
    if (!b || !d) return;
    const dt = Math.min(delta, 0.1);
    const k = 1 - Math.exp(-dt * 2.2);
    const now = b.uPointer.value as THREE.Vector2;
    now.x += (pointer.current.x - now.x) * k;
    now.y += (-pointer.current.y - now.y) * k;
    b.uTime.value += dt;
    b.uAspect.value = size.width / Math.max(1, size.height);
    d.uPointer.value.copy(now);
    d.uTime.value = b.uTime.value;
    d.uDpr.value = dpr;
  });

  return (
    <>
      <mesh frustumCulled={false} renderOrder={-1}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial ref={backdrop} vertexShader={vert} fragmentShader={frag} uniforms={backdropUniforms} defines={{ OCT: 3 }} depthTest={false} depthWrite={false} />
      </mesh>
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[position, 3]} />
          <bufferAttribute attach="attributes-aSeed" args={[seed, 1]} />
        </bufferGeometry>
        <shaderMaterial ref={dust} vertexShader={dustVert} fragmentShader={dustFrag} uniforms={dustUniforms} transparent depthTest={false} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </>
  );
}

/** Loaded lazily by HeroAtmosphere. */
export default function HeroAtmosphereScene({ pointer, high, active, onReady }: { pointer: RefObject<Pointer>; high: boolean; active: boolean; onReady: () => void }) {
  const [dpr, setDpr] = useState(high ? 0.75 : 0.6); // soft haze: the upscale is not visible
  const [bloom, setBloom] = useState(high);
  return (
    <Canvas
      dpr={dpr}
      flat
      linear
      frameloop={active ? "always" : "never"}
      // the hero scales this layer: measure the layout size, not the transformed one
      resize={{ offsetSize: true }}
      camera={{ position: [0, 0, 3], fov: 50 }}
      gl={{ antialias: false, depth: false, stencil: false, powerPreference: "high-performance" }}
      onCreated={onReady}
    >
      <PerformanceMonitor
        onDecline={() => {
          setBloom(false);
          setDpr((d) => Math.max(0.4, d - 0.15));
        }}
      />
      <Scene pointer={pointer} high={high} />
      {bloom && (
        <EffectComposer multisampling={0}>
          {/* only the lime motes are bright enough to pass the threshold */}
          <Bloom mipmapBlur intensity={0.5} luminanceThreshold={0.45} luminanceSmoothing={0.2} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
