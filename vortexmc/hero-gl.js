// VortexMC hero vortex, WebGL version. Loaded on demand by hero.js (dynamic import); about 3 KB, no libraries.
// One full-screen triangle and a fragment shader: gold spiral arms with fractal noise, a hot core and a few stars.
// create(canvas) returns {resize, draw, destroy}, or null when WebGL is unavailable, so hero.js keeps the 2D swirl.
const VS = `#version 300 es
void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const FS = `#version 300 es
precision mediump float;
uniform vec2 res; uniform float t; uniform vec2 tilt; uniform vec2 center;
out vec4 o;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
void main(){
  vec2 uv = gl_FragCoord.xy / res; uv.y = 1. - uv.y;
  float m = min(res.x * .45, res.y * .62);
  if (res.x < 900.) m = min(res.x * .55, res.y * .5);
  vec2 p = (uv - center) * res / m;
  float rot = -.25 + tilt.x * .22; float c = cos(rot), s = sin(rot);
  p = mat2(c, s, -s, c) * p;
  p.y /= (.62 - tilt.y * .12);
  float r = length(p), a = atan(p.y, p.x);
  float spin = t * .00018 / (.25 + r);                       // inner parts turn faster
  float sp = a * 3. - log(r + .04) * 2.6 * 3. / 3. + spin * 3.;
  float arm = pow(.5 + .5 * cos(sp * 1.0), 2.6);
  vec2 q = vec2(cos(a - log(r + .04) * -2.6 + spin), sin(a - log(r + .04) * -2.6 + spin)) * r * 3.2;
  float dust = fbm(q * 2.4 + t * .00004);
  float body = arm * (.45 + .9 * dust) * smoothstep(1.05, .15, r) * smoothstep(0., .08, r);
  float core = exp(-r * r * 22.) * 1.15 + exp(-r * 3.) * .12;
  vec2 g = floor(gl_FragCoord.xy / 2.);
  float star = step(.9965, h(g)) * (.5 + .5 * sin(t * .003 + h(g + 3.) * 40.)) * smoothstep(1.3, .2, r);
  vec3 deep = vec3(.62, .46, .2), gold = vec3(.89, .77, .56), hot = vec3(1., .93, .75);
  vec3 col = mix(deep, gold, clamp(body * 1.6, 0., 1.)) * body + hot * core + hot * star * .8;
  float al = clamp(max(max(body, core), star) * .9, 0., 1.);
  o = vec4(col * .9, al * .9);                               // premultiplied
}`;

export function create(canvas) {
  const gl = canvas.getContext('webgl2', {alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power'});
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const U = n => gl.getUniformLocation(prog, n);
  const u = {res: U('res'), t: U('t'), tilt: U('tilt'), center: U('center')};
  gl.bindVertexArray(gl.createVertexArray());
  gl.clearColor(0, 0, 0, 0);
  let W = 1, H = 1;
  return {
    resize(w, h, d) {
      // render at most 1.25x CSS pixels: the swirl is soft, and fill rate is the cost here
      const k = Math.min(d, 1.25); W = Math.round(w * k); H = Math.round(h * k);
      canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H);
    },
    draw(t, tx, ty) {
      const mobile = W / Math.min(devicePixelRatio, 1.25) < 900;
      gl.uniform2f(u.res, W, H); gl.uniform1f(u.t, t); gl.uniform2f(u.tilt, tx, ty);
      gl.uniform2f(u.center, mobile ? .5 : .68, mobile ? .26 : .5);
      gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  };
}
