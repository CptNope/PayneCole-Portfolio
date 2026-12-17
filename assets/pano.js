/* A small equirectangular 360° viewer in plain WebGL. No libraries.
   Pano(canvas).load(url) shows one image; drag, arrow keys and zoom() look around. */
(function () {
  'use strict';
  var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FS = [
    'precision highp float;',
    'uniform sampler2D t;uniform vec2 res;uniform float yaw,pitch,f;',
    'void main(){',
    ' vec2 p=gl_FragCoord.xy/res*2.-1.;p.x*=res.x/res.y;',
    ' vec3 d=normalize(vec3(p.x*f,p.y*f,-1.));',
    ' float cp=cos(pitch),sp=sin(pitch);d=vec3(d.x,d.y*cp-d.z*sp,d.y*sp+d.z*cp);',
    ' float cy=cos(yaw),sy=sin(yaw);d=vec3(d.x*cy-d.z*sy,d.y,d.x*sy+d.z*cy);',
    ' float u=atan(d.x,-d.z)/6.28318530718+.5;',
    ' float v=asin(clamp(d.y,-1.,1.))/3.14159265359+.5;',
    ' gl_FragColor=texture2D(t,vec2(u,1.-v));',
    '}'
  ].join('\n');

  function Pano(canvas) {
    this.c = canvas;
    this.yaw = 0; this.pitch = 0; this.fov = 70;
    this.spin = 0;            // radians per second of idle rotation
    this.ok = false; this.loaded = false; this.visible = true; this.raf = 0; this.last = 0;
    var gl = canvas.getContext('webgl', { antialias: false, alpha: false }) || canvas.getContext('experimental-webgl');
    if (!gl) return;
    this.gl = gl;
    var prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (s) {
      var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); gl.attachShader(prog, sh);
    });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.u = { res: gl.getUniformLocation(prog, 'res'), yaw: gl.getUniformLocation(prog, 'yaw'), pitch: gl.getUniformLocation(prog, 'pitch'), f: gl.getUniformLocation(prog, 'f') };
    this.tex = gl.createTexture();
    this.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    this.ok = true;
    this._bind();
  }

  Pano.prototype.load = function (url, done) {
    var self = this, gl = this.gl, img = new Image();
    img.onload = function () {
      gl.bindTexture(gl.TEXTURE_2D, self.tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); }
      catch (err) { if (done) done(false, 'blocked'); return; }   // e.g. the page opened straight from disk
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      self.loaded = true; self.draw(); if (done) done(true);
    };
    img.onerror = function () { if (done) done(false); };
    img.src = url;
  };

  Pano.prototype.resize = function () {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(this.c.clientWidth * dpr), h = Math.round(this.c.clientHeight * dpr);
    if (w && h && (this.c.width !== w || this.c.height !== h)) { this.c.width = w; this.c.height = h; }
  };

  Pano.prototype.draw = function () {
    if (!this.ok || !this.loaded) return;
    this.resize();
    var gl = this.gl;
    gl.viewport(0, 0, this.c.width, this.c.height);
    gl.uniform2f(this.u.res, this.c.width, this.c.height);
    gl.uniform1f(this.u.yaw, this.yaw); gl.uniform1f(this.u.pitch, this.pitch);
    gl.uniform1f(this.u.f, Math.tan(this.fov * Math.PI / 360));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  Pano.prototype.look = function (dyaw, dpitch) {
    this.yaw += dyaw; this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch + dpitch)); this.draw();
  };
  Pano.prototype.zoom = function (d) { this.fov = Math.max(38, Math.min(100, this.fov + d)); this.draw(); };

  Pano.prototype.run = function () {
    var self = this;
    cancelAnimationFrame(this.raf);
    if (!this.spin || !this.visible) return;
    this.last = 0;
    (function tick(t) {
      if (!self.spin || !self.visible) return;
      if (self.last) self.look(self.spin * Math.min(0.05, (t - self.last) / 1000), 0);
      self.last = t; self.raf = requestAnimationFrame(tick);
    })(0);
  };

  Pano.prototype._bind = function () {
    var self = this, c = this.c, down = null;
    function k() { return (self.fov * Math.PI / 180) / Math.max(1, c.clientHeight); }
    c.addEventListener('pointerdown', function (e) {
      down = { x: e.clientX, y: e.clientY, id: e.pointerId }; self.spin = 0; cancelAnimationFrame(self.raf);
      try { c.setPointerCapture(e.pointerId); } catch (err) {}
      c.parentNode.classList.add('drag'); if (self.onuse) self.onuse();
    });
    c.addEventListener('pointermove', function (e) {
      if (!down || e.pointerId !== down.id) return;
      self.look(-(e.clientX - down.x) * k(), (e.clientY - down.y) * k()); down.x = e.clientX; down.y = e.clientY;
    });
    function up() { down = null; c.parentNode.classList.remove('drag'); }
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('keydown', function (e) {
      var s = 0.12, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key];
      if (m) { e.preventDefault(); self.spin = 0; self.look(m[0], m[1]); if (self.onuse) self.onuse(); }
      else if (e.key === '+' || e.key === '=') self.zoom(-8);
      else if (e.key === '-') self.zoom(8);
    });
    c.addEventListener('wheel', function (e) {
      if (!document.fullscreenElement && !e.ctrlKey) return;   // let the page scroll
      e.preventDefault(); self.zoom(e.deltaY > 0 ? 5 : -5);
    }, { passive: false });
    window.addEventListener('resize', function () { self.draw(); });
    document.addEventListener('fullscreenchange', function () { setTimeout(function () { self.draw(); }, 60); });
  };

  window.Pano = Pano;
})();
