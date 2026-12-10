import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const RAMP = ' .:-=+*#%@'; // dark to bright
const EDGES = '|-/\\'; // order is relied on by edgeGlyph() in the shader
const GLYPHS = RAMP + EDGES;
const CELL_WIDTH = 8; // CSS pixels
const CELL_HEIGHT = 14;

const vertexShader = /* glsl */ `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const fragmentShader = /* glsl */ `
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform sampler2D tGlyphs;
uniform ivec2 cellSize;
uniform ivec2 grid;
uniform vec2 nearFar;

const int RAMP_COUNT = ${RAMP.length};
const float EDGE_THRESHOLD = 0.12;
const float EXPOSURE = 2.2;
const float BACKDROP = 0.25; // brightness behind the characters

// 1 / view distance. Unlike distance, this is linear across the screen on any
// flat surface, so its second difference ignores floors and walls.
float inverseDistance(ivec2 cell) {
  float depth = texelFetch(tDepth, clamp(cell, ivec2(0), grid - 1), 0).r;
  return mix(1.0 / nearFar.x, 1.0 / nearFar.y, depth);
}

// Glyph index for an outline on the nearer side of a depth jump, or -1.
int edgeGlyph(ivec2 cell) {
  float c = inverseDistance(cell);
  float l = inverseDistance(cell - ivec2(1, 0));
  float r = inverseDistance(cell + ivec2(1, 0));
  float d = inverseDistance(cell - ivec2(0, 1));
  float u = inverseDistance(cell + ivec2(0, 1));
  vec2 jump = vec2(2.0 * c - l - r, 2.0 * c - d - u) / c;
  if (max(jump.x, jump.y) < EDGE_THRESHOLD) return -1;

  vec2 slope = vec2(r - l, u - d) / vec2(cellSize);
  vec2 size = abs(slope);
  if (size.x > 2.0 * size.y) return RAMP_COUNT;
  if (size.y > 2.0 * size.x) return RAMP_COUNT + 1;
  return slope.x * slope.y < 0.0 ? RAMP_COUNT + 2 : RAMP_COUNT + 3;
}

void main() {
  ivec2 pixel = ivec2(gl_FragCoord.xy);
  ivec2 cell = pixel / cellSize;
  ivec2 inCell = pixel - cell * cellSize;

  // Compress highlights by the brightest channel so hues do not wash out.
  vec3 color = max(texelFetch(tColor, cell, 0).rgb, vec3(0.0)) * EXPOSURE;
  color /= 1.0 + 0.5 * max(color.r, max(color.g, color.b));
  color = min(color, vec3(1.0));
  float luma = pow(dot(color, vec3(0.2126, 0.7152, 0.0722)), 1.0 / 2.2);

  int glyph = clamp(int(luma * float(RAMP_COUNT)), 0, RAMP_COUNT - 1);
  if (texelFetch(tDepth, cell, 0).r >= 1.0) glyph = 0; // empty sky
  int edge = edgeGlyph(cell);
  if (edge >= 0 && luma > 0.18) glyph = edge;

  float ink = texelFetch(tGlyphs, ivec2(glyph * cellSize.x, 0) + inCell, 0).r;

  // Character density already darkens shadows, so lift the ink's own
  // brightness; a dim backdrop keeps surfaces reading as solid.
  float peak = max(max(color.r, color.g), max(color.b, 1e-4));
  vec3 inkColor = color / peak * mix(peak, 1.0, 0.4 * smoothstep(0.0, 0.1, peak));
  if (edge >= 0) inkColor *= 1.3;
  gl_FragColor = vec4(mix(color * BACKDROP, inkColor, ink), 1.0);
  #include <colorspace_fragment>
}`;

function drawGlyphs(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width * GLYPHS.length;
  canvas.height = height;
  const context = canvas.getContext('2d');
  context.fillStyle = '#000';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#fff';
  context.font = `bold ${Math.round(height * 0.95)}px monospace`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  [...GLYPHS].forEach((glyph, i) => {
    context.save();
    context.beginPath();
    context.rect(i * width, 0, width, height);
    context.clip(); // a wide glyph must not bleed into its neighbour
    context.fillText(glyph, (i + 0.5) * width, height / 2);
    context.restore();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

/** Renders a scene as coloured characters, one scene pixel per character. */
export class AsciiRenderer {
  #target;
  #quad;
  #uniforms;

  constructor(renderer) {
    this.renderer = renderer;
    this.domElement = renderer.domElement;
    this.#target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      samples: 4,
      depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
    });
    this.#uniforms = {
      tColor: { value: this.#target.texture },
      tDepth: { value: this.#target.depthTexture },
      tGlyphs: { value: null },
      cellSize: { value: new THREE.Vector2() },
      grid: { value: new THREE.Vector2() },
      nearFar: { value: new THREE.Vector2() },
    };
    this.#quad = new FullScreenQuad(
      new THREE.ShaderMaterial({
        uniforms: this.#uniforms,
        vertexShader,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
      })
    );
  }

  /** Resizes to CSS pixels and matches the camera to the character grid. */
  setSize(width, height, camera) {
    this.renderer.setSize(width, height);
    const ratio = this.renderer.getPixelRatio();
    const buffer = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    const cellWidth = Math.max(1, Math.round(CELL_WIDTH * ratio));
    const cellHeight = Math.max(1, Math.round(CELL_HEIGHT * ratio));
    const columns = Math.max(1, Math.ceil(buffer.x / cellWidth));
    const rows = Math.max(1, Math.ceil(buffer.y / cellHeight));

    this.#target.setSize(columns, rows);
    this.#uniforms.cellSize.value.set(cellWidth, cellHeight);
    this.#uniforms.grid.value.set(columns, rows);
    this.#uniforms.tGlyphs.value?.dispose();
    this.#uniforms.tGlyphs.value = drawGlyphs(cellWidth, cellHeight);

    camera.aspect = (columns * cellWidth) / (rows * cellHeight);
    camera.updateProjectionMatrix();
  }

  render(scene, camera) {
    this.#uniforms.nearFar.value.set(camera.near, camera.far);
    this.renderer.setRenderTarget(this.#target);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.#quad.render(this.renderer);
  }
}
