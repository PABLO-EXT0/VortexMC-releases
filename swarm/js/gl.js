// Small WebGL2 helpers: programs, textures, and pairs of textures that a program reads from and writes to.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const mix = (a, b, t) => a + (b - a) * t;
// Moves a towards b, at the same pace whatever the frame rate.
export const damp = (a, b, speed, dt) => mix(a, b, 1 - Math.exp(-speed * dt));
export const linear = hex => [1, 3, 5].map(k => Math.pow(parseInt(hex.slice(k, k + 2), 16) / 255, 2.2));

const FULL = `#version 300 es
layout(location=0) in vec2 q;out vec2 uv;void main(){uv=q*.5+.5;gl_Position=vec4(q,0.,1.);}`;
const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';

export class GL {
  constructor(canvas, clear = false) {
    const g = (this.g = canvas.getContext('webgl2', { antialias: true, alpha: clear, powerPreference: 'high-performance' }));
    if (!g) throw new Error('no WebGL2');
    this.float = !!g.getExtension('EXT_color_buffer_float');
    if (!this.float) g.getExtension('EXT_color_buffer_half_float');
    this.aniso = g.getExtension('EXT_texture_filter_anisotropic');
    this.blank = this.texture(1, 1, g.RGBA8, g.UNSIGNED_BYTE, new Uint8Array(4));
    this.tri = g.createVertexArray();
    g.bindVertexArray(this.tri);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    g.enableVertexAttribArray(0);
    g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.none = g.createVertexArray();
  }

  program(fragment, vertex) {
    const g = this.g, p = g.createProgram();
    for (const [type, code] of [[g.VERTEX_SHADER, vertex ? HEAD + vertex : FULL], [g.FRAGMENT_SHADER, HEAD + fragment]]) {
      const s = g.createShader(type);
      g.shaderSource(s, code); g.compileShader(s); g.attachShader(p, s);
      p.shaders = [...(p.shaders || []), s];
    }
    g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error(p.shaders.map(s => g.getShaderInfoLog(s)).join('\n') + g.getProgramInfoLog(p));
    const uniforms = {};
    for (let i = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const u = g.getActiveUniform(p, i);
      uniforms[u.name.replace('[0]', '')] = [g.getUniformLocation(p, u.name), u.type];
    }
    return { p, uniforms };
  }

  // Values a program does not use are skipped, so one set can be handed to several programs.
  use(prog, values) {
    const g = this.g; let unit = 0;
    g.useProgram(prog.p);
    for (const [name, v] of Object.entries(values)) {
      const u = prog.uniforms[name]; if (!u) continue;
      const at = u[0];
      switch (u[1]) {
        case g.SAMPLER_2D: g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, v || this.blank); g.uniform1i(at, unit++); break;
        case g.FLOAT_MAT3: g.uniformMatrix3fv(at, true, v); break;
        case g.FLOAT_MAT4: g.uniformMatrix4fv(at, false, v); break;
        case g.FLOAT_VEC4: g.uniform4fv(at, v); break;
        case g.FLOAT_VEC3: g.uniform3fv(at, v); break;
        case g.FLOAT_VEC2: g.uniform2fv(at, v); break;
        case g.FLOAT: g.uniform1f(at, v); break;
        default: g.uniform1i(at, v);
      }
    }
  }

  texture(w, h, inside, type, data) {
    const g = this.g, t = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, t);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    g.texImage2D(g.TEXTURE_2D, 0, inside, w, h, 0, g.RGBA, type, data);
    this.params(g.NEAREST, g.NEAREST);
    return t;
  }
  params(small, large) {
    const g = this.g;
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, small);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, large);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
  }
  picture(image) {
    const g = this.g, t = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, t);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, image);
    g.generateMipmap(g.TEXTURE_2D);
    this.params(g.LINEAR_MIPMAP_LINEAR, g.LINEAR);
    if (this.aniso) g.texParameterf(g.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 6);
    return t;
  }

  // Two textures of numbers: `now` is read while the other one is written, then they trade places.
  pair(w, h, data) {
    const g = this.g, make = () => {
      const t = this.texture(w, h, this.float ? g.RGBA32F : g.RGBA16F, g.FLOAT, data), f = g.createFramebuffer();
      g.bindFramebuffer(g.FRAMEBUFFER, f);
      g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0);
      const ok = g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE;
      g.bindFramebuffer(g.FRAMEBUFFER, null);
      if (!ok && !g.isContextLost()) throw new Error('this graphics card cannot store the pieces');
      return { t, f };
    };
    return { w, h, now: make(), next: make() };
  }
  into(pair, prog, values) {
    const g = this.g;
    g.bindFramebuffer(g.FRAMEBUFFER, pair.next.f);
    g.viewport(0, 0, pair.w, pair.h);
    g.disable(g.BLEND); g.disable(g.DEPTH_TEST);
    this.use(prog, values); this.fill();
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    [pair.now, pair.next] = [pair.next, pair.now];
  }
  fill() { this.g.bindVertexArray(this.tri); this.g.drawArrays(this.g.TRIANGLES, 0, 3); }
}
