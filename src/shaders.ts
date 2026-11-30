/**
 * Custom GLSL Shaders for the 3-Stage Scroll-Morphing Diorama:
 * 1. Primary Display Shader (smoothly crossfades MacBook -> Ultrawide AI Dashboard -> 4K OLED Cinema Movie
 *    with dynamic warm cinema color-shifting & subtle filmic flicker!)
 * 2. Scrolling Vertical Code Monitor Shader (continuous GPU UV scrolling terminal logs)
 * 3. Translucent Floating Mobile UI Card Shader (soft glowing wireframe cards)
 * 4. Studio Atmosphere Dust Shader
 */

export const PRIMARY_SCREEN_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const PRIMARY_SCREEN_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexMobile;
  uniform sampler2D uTexWebAi;
  uniform sampler2D uTexMovie;
  uniform float uW1;
  uniform float uW2;
  uniform float uW3;
  uniform float uTime;
  uniform float uFlicker;

  varying vec2 vUv;

  void main() {
    vec3 col1 = texture2D(uTexMobile, vUv).rgb;
    vec3 col2 = texture2D(uTexWebAi, vUv).rgb;

    // Stage 3: dynamic warm color-shifting & gentle camera pan on 4K OLED Movie
    vec2 movieUv = vec2(
      clamp(vUv.x * 0.92 + 0.04 + sin(uTime * 0.18) * 0.03, 0.0, 1.0),
      vUv.y
    );
    vec3 col3 = texture2D(uTexMovie, movieUv).rgb;
    vec3 warmShift = mix(vec3(1.06, 0.94, 0.84), vec3(0.96, 0.98, 1.08), sin(uTime * 0.55) * 0.5 + 0.5);
    col3 *= warmShift * (0.94 + uFlicker * 0.18);

    vec3 blended = col1 * uW1 + col2 * uW2 + col3 * uW3;

    // Subtle crisp display vignette & anti-glare sheen
    float vig = smoothstep(0.0, 0.04, vUv.x) * smoothstep(1.0, 0.96, vUv.x)
              * smoothstep(0.0, 0.04, vUv.y) * smoothstep(1.0, 0.96, vUv.y);
    blended *= mix(0.86, 1.04, vig);

    gl_FragColor = vec4(blended, 1.0);
  }
`;

export const VERTICAL_CODE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const VERTICAL_CODE_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uOpacity;

  varying vec2 vUv;

  void main() {
    vec2 scrolledUv = vec2(vUv.x, fract(vUv.y - uTime * 0.065));
    vec3 col = texture2D(uMap, scrolledUv).rgb;
    float scan = 0.95 + 0.05 * sin(vUv.y * 80.0 - uTime * 3.0);
    gl_FragColor = vec4(col * scan * 1.1, uOpacity);
  }
`;

export const FLOATING_UI_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const FLOATING_UI_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform float uTime;

  varying vec2 vUv;

  void main() {
    vec3 texel = texture2D(uMap, vUv).rgb;
    float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
    float borderGlow = (1.0 - smoothstep(0.0, 0.05, edge)) * 0.45;
    float shimmer = smoothstep(0.85, 1.0, sin((vUv.x + vUv.y) * 4.5 - uTime * 1.8)) * 0.16;

    vec3 col = texel + vec3(0.988, 0.639, 0.067) * (borderGlow + shimmer);
    float alpha = uOpacity * 0.84;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

export const DUST_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;

  attribute float aScale;
  attribute float aPhase;

  varying float vAlpha;
  varying float vMix;

  void main() {
    vec3 pos = position;
    pos.y += sin(uTime * 0.34 + aPhase * 4.0) * 0.16;
    pos.x += cos(uTime * 0.24 + aPhase * 3.0) * 0.12;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float dist = max(-mvPosition.z, 1.0);
    gl_PointSize = aScale * uPixelRatio * (15.0 / dist);

    float twinkle = 0.55 + 0.45 * sin(uTime * 1.1 + aPhase * 5.0);
    vAlpha = twinkle * smoothstep(14.0, 3.0, dist) * 0.28;
    vMix = fract(aPhase * 1.618);
  }
`;

export const DUST_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  varying float vAlpha;
  varying float vMix;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float shape = smoothstep(0.48, 0.08, d);
    if (shape < 0.02) discard;

    vec3 col = mix(uColorA, uColorB, vMix);
    gl_FragColor = vec4(col, shape * vAlpha);
  }
`;
