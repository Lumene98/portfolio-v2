import { depth, logoCount, rowGap, rows } from './ride';

const float = (value: number) => value.toFixed(3);

const thermal = /* glsl */`
vec3 thermal(float t) {
  vec3 violet = vec3(.075, .012, .3), magenta = vec3(.72, .012, .24), orange = vec3(1., .19, .012), white = vec3(1.9, 1.35, .82);
  vec3 c = mix(vec3(0.), violet, smoothstep(0., .22, t));
  c = mix(c, magenta, smoothstep(.2, .5, t));
  c = mix(c, orange, smoothstep(.48, .76, t));
  return mix(c, white, smoothstep(.76, 1.08, t));
}
`;

export const common = /* glsl */`
precision highp float;
uniform float uTime, uPixel;
uniform vec4 uRing;
/** Where the surfer is: x, row, and how hard the wake trails behind (signed). */
uniform vec3 uRider;
/** Centre of the deck, and the way across the screen. */
uniform vec3 uOrigin, uRight;
varying vec2 vSize, vAt, vPlane;
varying vec3 vHeat;
float surface(float x, float row) {
  float back = row / ${rows - 1}.;
  return -4.7 + 4. * pow(back, .75) + sin(x * .46 - uTime * 1.05 + row * .5) * (.95 - back * .5) + sin(x * 1.07 - uTime * 1.7 + row * 1.9) * .2 + sin(x * .19 + uTime * .4 + row) * .3;
}
float ring(vec2 p) { float age = uTime - uRing.z; if (age < 0. || age > 2.4) return 0.; float d = distance(p, uRing.xy) - age * 6.; return exp(-d * d * 2.4) * exp(-age * 1.9) * uRing.w; }
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float noise(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f)); }
/** Places a bar of the given centre and half size, padded by a pixel for soft edges. */
vec4 bar(vec3 centre, vec2 halfSize) {
  vec2 grown = halfSize + uPixel;
  vAt = position.xy * 2. * grown; vSize = halfSize; vPlane = centre.xy + vAt;
  return projectionMatrix * viewMatrix * vec4(centre + vec3(vAt, 0.), 1.);
}
`;

/** aBar: column, row. vHeat: brightness, depth, seed. */
export const seaVertex = /* glsl */`
attribute vec3 aBar;
uniform vec3 uGrid;
uniform float uShift;
${common}
void main() {
  float row = aBar.y, back = row / ${rows - 1}.;
  float column = aBar.x + uShift;
  float seed = .12 * noise((column - uGrid.x * .5) * .09 + row * 31.);
  float x = (column - (uGrid.x - 1.) * .5 + fract(row * .5)) * uGrid.y;
  float z = -row * ${float(rowGap)}, near = 1. - smoothstep(0., 1.8, abs(row - uRider.y)), wake = (uRider.x - x) * sign(uRider.z);
  float foam = near * smoothstep(.2, 1.4, wake) * exp(-max(wake, 0.) * .42) * abs(uRider.z);
  float top = surface(x, row) + (hash(column - uGrid.x * .5 + row * 517.) - .5) * .045 + noise(column * .31 - uTime * 2.2 + row * 7.) * .22;
  top += foam * (.1 + .7 * pow(noise(seed * 60. + uTime * 7.), 2.2));
  top += ring(vec2(x, top)) * .5;
  // Let the crest wash over the rail without burying the surfer's feet.
  float ratio = (z - cameraPosition.z) / (uOrigin.z - cameraPosition.z);
  vec2 deck = mix(cameraPosition.xy, uOrigin.xy, ratio);
  float across = (x - deck.x) / ratio;
  float channel = (1. - smoothstep(.65, 2.65, abs(across))) * step(row, uRider.y);
  float crest = deck.y - .10 + .08 * (seed - .06) + .09 * foam;
  top -= channel * max(0., top - crest) * .94;
  float bottom = -7.4;
  gl_Position = bar(vec3(x, (top + bottom) * .5, z), vec2(uGrid.y * .5, (top - bottom) * .5));
  float axis = uOrigin.x - (z - uOrigin.z) * uRight.z / uRight.x;
  vec2 away = vec2(x - axis, top - uOrigin.y - 1.6) * vec2(.42, .34);
  float shade = 1. - .85 * exp(-dot(away, away)) * smoothstep(-.3, .3, row - uRider.y);
  vHeat = vec3((1. + foam * .5 + ring(vec2(x, top)) * .6) * shade, back, seed);
}
`;

/** One quad that shows the 3D surfer as bars. */
export const riderVertex = /* glsl */`
varying vec2 vAt;
uniform vec3 uOrigin, uRight;
uniform vec2 uFrame;
void main() {
  vAt = position.xy * 2. * uFrame.x;
  gl_Position = projectionMatrix * viewMatrix * vec4(uOrigin + uRight * vAt.x + vec3(0., uFrame.y + vAt.y, 0.), 1.);
}
`;

/** aDrop: position, heat left. Water thrown off the rail. */
export const sprayVertex = /* glsl */`
attribute vec4 aDrop;
uniform vec3 uGrid;
${common}
void main() {
  gl_Position = bar(aDrop.xyz, vec2(uGrid.z * .9, .03 + .2 * aDrop.w) * step(.001, aDrop.w));
  vHeat = vec3(.18 + .85 * aDrop.w, 0., 0.);
}
`;

/** aRun: logo, column, centre, half length in logo units. */
export const logoVertex = /* glsl */`
attribute vec4 aRun;
uniform vec4 uLogos[${logoCount}];
${common}
void main() {
  vec4 logo = uLogos[int(aRun.x)];
  float grow = 1. + logo.w * .22;
  vec2 at = logo.xy + aRun.yz * logo.z * grow;
  gl_Position = bar(vec3(at, ${float(depth.logos)}), vec2(logo.z * grow * .0092, aRun.w * logo.z * grow));
  vHeat = vec3(.56 + logo.w * .55 + ring(at) * .3, 0., 0.);
}
`;

/** aBar: column across the sun, side of the slit, seed. */
export const sunVertex = /* glsl */`
attribute vec3 aBar;
uniform vec3 uSun, uGrid;
${common}
void main() {
  float x = aBar.x * uSun.z, reach = sqrt(max(0., uSun.z * uSun.z - x * x));
  float breath = 1. + .02 * sin(uTime * 1.3 + aBar.x * 9.) + .025 * hash(aBar.z * 77.);
  gl_Position = bar(vec3(uSun.xy, ${float(depth.sun)}) + uRight * x, vec2(uGrid.z * 1.5, reach * breath));
  vHeat = vec3(1., 0., aBar.z);
}
`;

/** aBar: position along the sky, height, seed. Loose light drifting over the horizon. */
export const airVertex = /* glsl */`
attribute vec3 aBar;
uniform vec3 uGrid;
uniform float uHalf, uCentre;
${common}
void main() {
  float wide = uHalf * 3.2, x = mod(aBar.x * wide - uTime * (.5 + aBar.z * 1.6) - uCentre, wide) - wide * .5 + uCentre;
  float y = .6 + aBar.y * 6.4, burst = smoothstep(.45, .95, noise(x * .5 + aBar.y * 40.));
  gl_Position = bar(vec3(x, y, -4. - 14. * fract(aBar.z * 7.3)), vec2(uGrid.z, .05 + burst * .5 * aBar.z));
  vHeat = vec3(.08 + burst * .3 + ring(vec2(x, y)) * .4, 0., 0.);
}
`;

export const fragment = /* glsl */`
precision highp float;
uniform float uTime, uPixel, uKind;
uniform vec3 uSun, uGrid;
varying vec2 vSize, vAt, vPlane;
varying vec3 vHeat;
${thermal}float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
void main() {
  float cover = (1. - smoothstep(vSize.x - uPixel, vSize.x + uPixel, abs(vAt.x))) * (1. - smoothstep(vSize.y - uPixel, vSize.y + uPixel, abs(vAt.y)));
  float heat = vHeat.x;
  if (uKind < .5) {
    float deep = vSize.y - vAt.y, seed = vHeat.z;
    float cell = deep / (.86 + seed * 1.8) - uTime * (.12 + seed * .45), gap = fract(cell);
    float dash = smoothstep(0., .05, gap) * (1. - smoothstep(.86, .92, gap));
    dash = mix(1., dash, smoothstep(.25, .8, deep));
    float spark = pow(fract(-vPlane.y * .16 - uTime * .35 + seed), 16.) * step(.83, hash(seed * 31.));
    heat *= .8 * exp(-deep * 2.6) + .3 * exp(-deep * .5) + spark * .3 * exp(-deep * .25) + .12 * hash(floor(cell) + seed * 9.) * exp(-deep * .2);
    heat *= mix(1., .5, pow(vHeat.y, .7));
    heat *= mix(.3, 1., smoothstep(-6.4, -3.3, vPlane.y));
    float lit = dash * (1. - smoothstep(uGrid.z - uPixel, uGrid.z + uPixel, abs(vAt.x)));
    float solid = smoothstep(.0, .16, deep) * .93 * step(abs(vAt.x), vSize.x) * step(abs(vAt.y), vSize.y);
    gl_FragColor = vec4(thermal(heat) * lit * cover, max(solid, lit * cover * smoothstep(0., .14, heat)));
    return;
  } else if (uKind > 1.5) {
    float y = (vPlane.y - uSun.y) / uSun.z, slit = fract((y + uTime * .03) * 5.);
    float open = mix(1., smoothstep(.0, .06, slit - mix(.62, .0, smoothstep(-1., .35, y))), step(y, .35));
    heat = mix(.4, .92, smoothstep(-.9, .95, y)); cover *= open;
  }
  if (cover * heat < .003) discard;
  gl_FragColor = vec4(thermal(heat) * cover, cover * smoothstep(0., .14, heat));
}
`;

/** Reads heat, light and part number down the middle of each column. */
export const riderFragment = /* glsl */`
precision highp float;
uniform sampler2D uMap;
uniform vec2 uFrame;
uniform float uTime, uPixel, uColumn, uBlock;
varying vec2 vAt;
${thermal}
vec4 read(vec2 at) { vec4 s = texture2D(uMap, at / uFrame.x * .5 + .5); return vec4(s.rgb / max(s.a, .001), s.a); }
void main() {
  float middle = (floor(vAt.x / uColumn) + .5) * uColumn;
  vec2 at = vec2(middle, vAt.y);
  if (uBlock > 0.) at = (floor(at / uBlock) + .5) * uBlock;
  vec4 here = read(at);
  float solid = smoothstep(.4, .6, here.a);
  float rim = 0.;
  for (int i = 0; i < 12; i++) { float a = float(i) * .5236; rim = max(rim, read(at + vec2(cos(a), sin(a)) * .15).a); }
  float cut = max(solid, smoothstep(.4, .6, rim));
  if (cut < .01) discard;
  float slit = max(uPixel * 1.4, .02);
  vec4 above = read(at + vec2(0., slit)), below = read(at - vec2(0., slit));
  float seam = uBlock > 0. ? step(.06, abs(vAt.y - at.y) / uBlock - .4) : step(.03, abs(above.b - below.b)) + step(.1, abs(above.r - below.r));
  float bar = 1. - smoothstep(uColumn * .33 - uPixel, uColumn * .33 + uPixel, abs(vAt.x - middle));
  float heat = here.r / .8;
  heat *= .74 + .36 * here.g;
  heat += pow(fract(-vAt.y * .13 + uTime * .5 + fract(middle * 7.3)), 18.) * .16 * step(.2, heat);
  float lit = bar * (1. - min(1., seam) * .85) * solid;
  gl_FragColor = vec4(thermal(heat) * lit, cut * .97);
}
`;
