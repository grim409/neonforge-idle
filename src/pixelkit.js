// ============================================================================
// NEONFORGE — Pixel kit: mesh builder, 3x5 bitmap font, shaders, sky painter
//
// Everything in the world is drawn by ONE material (makeWorldMaterial), so the
// whole tower is a few dozen draw calls. The scene renders at true pixel-art
// resolution (~230 px across on a phone), then a composite pass adds outlines,
// ambient occlusion, bloom, colour grading and dithering.
// ============================================================================
import * as THREE from '../vendor/three.module.min.js';

export const TOWER = { W: 9, D: 3.6, H: 2.9, GH: 2.9 };

// ---- Surface patterns (second half lives in the fragment shader) ----
export const P = { FLAT: 0, PANEL: 1, HAZARD: 2, BELT: 3, GRATE: 4, WINDOWS: 5, FLICKER: 6, SHUTTER: 7, BRICK: 8, SCREEN: 9, TILE: 10, STARS: 11, MELT: 12 };

// ---- 3x5 bitmap font: five octal digits per glyph, top row first ----
const GLYPHS = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152',
  K: '55655', L: '44447', M: '57755', N: '65555', O: '75557', P: '75744', Q: '75571', R: '65655', S: '34216', T: '72222',
  U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247',
  0: '75557', 1: '26227', 2: '71747', 3: '71317', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717',
  '+': '02720', '-': '00700', '.': '00002', ':': '02020', '/': '11244', '×': '05250', '%': '51245', '!': '22202', '?': '71202',
  '₡': '27472', '◆': '02772', 'Ψ': '57222', '*': '52725', '(': '12221', ')': '42224', ',': '00024', "'": '22000', '>': '42124', ' ': '00000'
};
// Letters that need more than three columns: [width, five rows]
const WIDE = { N: [4, 9, 13, 11, 9, 9], M: [5, 17, 27, 21, 17, 17], W: [5, 17, 17, 21, 21, 10], Q: [4, 6, 9, 9, 10, 5] };
const glyphWidth = ch => (WIDE[ch] ? WIDE[ch][0] : 3);
export function textWidth(str) { let w = -1; for (const ch of str.toUpperCase()) w += glyphWidth(ch) + 1; return w; }
export function eachTextPixel(str, fn) {
  let ox = 0;
  for (const ch of str.toUpperCase()) {
    const wide = WIDE[ch], g = GLYPHS[ch] || GLYPHS['?'], w = glyphWidth(ch);
    for (let r = 0; r < 5; r++) {
      const bits = wide ? wide[r + 1] : +g[r];
      for (let c = 0; c < w; c++) if (bits & ((1 << (w - 1)) >> c)) fn(ox + c, r);
    }
    ox += w + 1;
  }
}
export function drawText(ctx, str, x, y, color, scale = 1, outline = '#0b0a14') {
  x = Math.round(x); y = Math.round(y);
  if (outline) {
    ctx.fillStyle = outline;
    eachTextPixel(str, (px, py) => ctx.fillRect(x + (px - 1) * scale, y + (py - 1) * scale, 3 * scale, 3 * scale));
  }
  ctx.fillStyle = color;
  eachTextPixel(str, (px, py) => ctx.fillRect(x + px * scale, y + py * scale, scale, scale));
}

// Chunky 5x7 signage font, seven 5-bit rows per letter
const SIGN = {
  N: [17, 25, 25, 21, 19, 19, 17], E: [31, 16, 16, 30, 16, 16, 31], O: [14, 17, 17, 17, 17, 17, 14],
  F: [31, 16, 16, 30, 16, 16, 16], R: [30, 17, 17, 30, 20, 18, 17], G: [14, 17, 16, 23, 17, 17, 14]
};

// ---- Mesh builder -----------------------------------------------------------
const tmpColor = new THREE.Color();
export class Kit {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.mat = []; this.idx = []; }
  _quad(a, b, c, d, n, col, p, e) {
    const i = this.pos.length / 3;
    tmpColor.set(col);
    for (const v of [a, b, c, d]) {
      this.pos.push(v[0], v[1], v[2]);
      this.nor.push(n[0], n[1], n[2]);
      this.col.push(tmpColor.r, tmpColor.g, tmpColor.b);
      this.mat.push(p, e);
    }
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  // x,z = centre, y = bottom
  box(x, y, z, w, h, d, col, { p = 0, e = 0, top = null } = {}) {
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2;
    this._quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], col, p, e);
    this._quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], col, p, e);
    this._quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], col, p, e);
    this._quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], col, p, e);
    this._quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], top || col, top ? 0 : p, e);
    this._quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], col, p, e);
    return this;
  }
  // axis: 'x' | 'y' | 'z'. x,y,z = centre
  cyl(x, y, z, r, len, axis, col, { p = 0, e = 0, seg = 10, r2 = r } = {}) {
    const at = (a, rad, t) => {
      const c = Math.cos(a) * rad, s = Math.sin(a) * rad;
      return axis === 'y' ? [x + c, y + t, z + s] : axis === 'x' ? [x + t, y + c, z + s] : [x + c, y + s, z + t];
    };
    const nr = a => {
      const c = Math.cos(a), s = Math.sin(a);
      return axis === 'y' ? [c, 0, s] : axis === 'x' ? [0, c, s] : [c, s, 0];
    };
    const flip = axis === 'y';
    const cap = s => (axis === 'y' ? [0, s, 0] : axis === 'x' ? [s, 0, 0] : [0, 0, s]);
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      const q = [at(a0, r, -len / 2), at(a1, r, -len / 2), at(a1, r2, len / 2), at(a0, r2, len / 2)];
      if (flip) q.reverse();
      this._quad(...q, nr((a0 + a1) / 2), col, p, e);
      const ct = at(0, 0, len / 2), cb = at(0, 0, -len / 2);
      const t0 = at(a0, r2, len / 2), t1 = at(a1, r2, len / 2), b0 = at(a0, r, -len / 2), b1 = at(a1, r, -len / 2);
      if (flip) { this._quad(ct, t1, t0, ct, cap(1), col, p, e); this._quad(cb, b0, b1, cb, cap(-1), col, p, e); }
      else { this._quad(ct, t0, t1, ct, cap(1), col, p, e); this._quad(cb, b1, b0, cb, cap(-1), col, p, e); }
    }
    return this;
  }
  // Flat-faced hoop around an axis
  ring(x, y, z, r, thick, axis, col, { e = 0, seg = 16 } = {}) {
    const ro = r + thick / 2, ri = r - thick / 2, h = thick * 0.6;
    const at = (a, rad, t) => {
      const c = Math.cos(a) * rad, q = Math.sin(a) * rad;
      return axis === 'y' ? [x + q, y + t, z + c] : axis === 'x' ? [x + t, y + c, z + q] : [x + c, y + q, z + t];
    };
    const nr = (a, k) => { const c = Math.cos(a) * k, q = Math.sin(a) * k; return axis === 'y' ? [q, 0, c] : axis === 'x' ? [0, c, q] : [c, q, 0]; };
    const cap = k => (axis === 'y' ? [0, k, 0] : axis === 'x' ? [k, 0, 0] : [0, 0, k]);
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2, am = (a0 + a1) / 2;
      this._quad(at(a0, ri, h), at(a0, ro, h), at(a1, ro, h), at(a1, ri, h), cap(1), col, 0, e);
      this._quad(at(a1, ri, -h), at(a1, ro, -h), at(a0, ro, -h), at(a0, ri, -h), cap(-1), col, 0, e);
      this._quad(at(a0, ro, h), at(a0, ro, -h), at(a1, ro, -h), at(a1, ro, h), nr(am, 1), col, 0, e);
      this._quad(at(a1, ri, h), at(a1, ri, -h), at(a0, ri, -h), at(a0, ri, h), nr(am, -1), col, 0, e);
    }
    return this;
  }
  // Voxel lettering facing +z. x,y = top-left corner
  text(str, x, y, z, size, col, { e = 1, depth = 0.08, p = 0, vertical = false } = {}) {
    if (vertical) {
      [...str].forEach((ch, i) => this.text(ch, x, y - i * size * 6.2, z, size, col, { e, depth, p }));
      return this;
    }
    eachTextPixel(str, (px, py) => this.box(x + (px + 0.5) * size, y - (py + 1) * size, z, size, size, depth, col, { e, p }));
    return this;
  }
  sign(str, x, y, z, size, col, { e = 1.5, depth = 0.1 } = {}) {
    [...str].forEach((ch, i) => SIGN[ch].forEach((bits, r) => {
      for (let c = 0; c < 5; c++) if (bits & (16 >> c)) this.box(x + (i * 6 + c + 0.5) * size, y - (r + 1) * size, z, size, size, depth, col, { e });
    }));
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.mat, 2));
    g.setIndex(this.idx);
    return g;
  }
}

// ---- Shared GLSL ------------------------------------------------------------
const COMMON = /* glsl */`
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float bayer(vec2 f){ ivec2 q=ivec2(f)&3; int i=q.x+q.y*4;
  float m[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.); return (m[i]+.5)/16.; }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
`;

const WORLD_VERT = /* glsl */`
attribute vec2 aMat;
varying vec3 vC, vN, vW, vO; varying vec2 vM;
void main(){
  vec4 lp=vec4(position,1.); vec3 n=normal; vC=color; vO=position; vM=aMat;
  #ifdef USE_INSTANCING
    lp=instanceMatrix*lp; n=mat3(instanceMatrix)*n;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vC*=instanceColor;
  #endif
  vec4 w=modelMatrix*lp; vN=normalize(mat3(modelMatrix)*n); vW=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;

const LIGHTING = /* glsl */`
uniform float uT, uMirror, uTop, uSurge;
uniform float uDark;          // everything in the tower above this height has no power
uniform vec4 uRoom[10];      // rgb = lamp colour, a = brightness
uniform vec3 uSkyLight, uStreetGlow;
uniform vec4 uDL[6]; uniform vec3 uDC[6];
const float TW=${(TOWER.W / 2).toFixed(2)}, TD=${(TOWER.D / 2).toFixed(2)}, FH=${TOWER.H.toFixed(2)}, GH=${TOWER.GH.toFixed(2)};
float dead(vec3 w){ return step(uDark,w.y)*step(abs(w.x),TW+2.2)*step(w.z,TD+.5); }
vec3 lightAt(vec3 w, vec3 n, float dither){
  float fi=w.y<GH?0.:floor((w.y-GH)/FH)+1.;
  float y0=fi<.5?0.:GH+(fi-1.)*FH, h=fi<.5?GH:FH;
  bool inside=abs(w.x)<TW+.12&&w.z<TD+.16&&w.z>-TD-.05&&w.y<uTop;
  // Night sky from above-left, bounced neon from the street below
  float up=n.y*.5+.5;
  vec3 L=mix(uStreetGlow*exp(-w.y*.22),uSkyLight,up)*.55;
  float key=max(dot(n,normalize(vec3(-.55,.55,.62))),0.);
  if(!inside) L+=uSkyLight*floor(key*4.+dither)/4.*1.1;
  // Three ceiling lamps per floor, found by formula instead of a light list
  vec4 room=uRoom[int(clamp(fi,0.,9.))];
  float sum=0.;
  for(int i=0;i<3;i++){
    vec3 d=vec3((float(i)-1.)*2.9,y0+h-.42,.35)-w; float q=dot(d,d);
    sum+=(max(dot(n,d*inversesqrt(q)),0.)*.8+.2)/(1.+q*.42);
  }
  sum=mix(sum,floor(sum*8.+dither)/8.,.7);
  if(w.y>uTop){ float hy=w.y-uTop; float nearS=exp(-hy*.32)*smoothstep(-2.2,1.2,w.z+1.6)*step(abs(w.x),TW+2.2)*step(uTop,uDark);
    L+=(vec3(1.,.16,.38)*exp(-pow(w.x+1.9,2.)*.10)+vec3(.10,.85,.75)*exp(-pow(w.x-1.7,2.)*.10))*nearS*(.35+.65*max(n.y,0.))*.85; L*=1.15; }
  if(inside) L=L*.30+room.rgb*(sum*1.95+.10)*room.a;
  else { // light spilling out of the open front onto whatever is outside
    float spill=exp(-max(w.z-TD,0.)*.55)*step(w.z,8.)*smoothstep(TW+3.,TW-1.,abs(w.x))*step(w.y,uTop+.5);
    L+=room.rgb*room.a*spill*.16*max(-n.z+1.2,0.);
  }
  for(int i=0;i<6;i++){ if(uDL[i].w<=0.) continue;
    vec3 d=uDL[i].xyz-w; float q=dot(d,d); float r=uDL[i].w;
    float a=max(1.-q/(r*r),0.); L+=uDC[i]*floor(a*a*4.+dither)/4.*(max(dot(n,normalize(d)),0.)*.7+.3); }
  return L;
}`;

const WORLD_FRAG = /* glsl */`
precision highp float;
varying vec3 vC, vN, vW, vO; varying vec2 vM;
uniform float uBelt;
${COMMON}
${LIGHTING}
void main(){
  vec3 w=vec3(vW.x,vW.y*uMirror,vW.z), n=normalize(vec3(vN.x,vN.y*uMirror,vN.z));
  if(uMirror<0.&&w.y<.02) discard;
  float dz=bayer(gl_FragCoord.xy); vec3 a=vC; float e=vM.y; int p=int(vM.x+.5);
  // face-local 2D coordinates
  vec2 f=abs(n.z)>.6?vO.xy:abs(n.x)>.6?vO.zy:vO.xz;
  float grime=vnoise(f*2.3)*.6+hash(floor(f*9.))*.4;
  if(p==1){ vec2 g=fract(f/vec2(1.5,.98)+vec2(.5*step(.5,fract(f.y/1.96)),0.)); float seam=step(g.x,.045)+step(g.y,.07);
    a*=1.-.38*min(seam,1.); a*=1.+.16*step(.93,g.y); a*=.78+.36*grime; float st=vnoise(vec2(f.x*3.,f.y*.5)); a*=1.-.28*step(.68,st); }
  else if(p==2){ float s=step(.5,fract((f.x+f.y)*1.9)); a=mix(vec3(.022,.02,.03),a,s)*(.75+.35*grime); }
  else if(p==3){ float r=fract(vO.x*3.2-uBelt*3.2); a*=.65+.55*step(.3,r); if(n.y>.5&&fract((vO.x-uBelt)*.62)<.09&&abs(fract(vO.z*1.)-.05)<.6) a=mix(a,vec3(.75,.33,.06),.55); }
  else if(p==4){ vec2 g=fract(f*2.); float k=step(g.x,.12)+step(g.y,.12); a*=1.-.35*min(k,1.); a*=.8+.35*grime; }
  else if(p==5){ vec2 c=vec2(f.x*1.7,f.y*1.35), id=floor(c), g=fract(c); float lit=hash(id+floor(vC.xy*91.));
    float on=step(.62,lit)*step(.22,g.x)*step(g.x,.80)*step(.28,g.y)*step(g.y,.78);
    vec3 wc=lit>.93?vec3(.25,1.,.85):lit>.85?vec3(1.,.28,.45):vec3(1.,.62,.28);
    float dark=step(.22,g.x)*step(g.x,.80)*step(.28,g.y)*step(g.y,.78);
    a*=(1.-.5*dark)*(.8+.3*grime); if(abs(n.y)<.5&&on>0.){ gl_FragColor=vec4(wc*(.34+.42*fract(lit*17.)),1.); return; } }
  else if(p==6){ float k=step(.06,fract(sin(floor(uT*11.)*12.9)*437.5)); e*=mix(1.,.35+.65*k,step(.55,sin(uT*.7+vO.y))); }
  else if(p==7){ a*=.62+.5*step(.4,fract(f.y*3.4)); a*=.8+.3*grime; }
  else if(p==8){ vec2 b=f*vec2(1.7,3.6); b.x+=.5*mod(floor(b.y),2.); vec2 g=fract(b); a*=1.-.4*max(step(g.x,.09),step(g.y,.16)); a*=.78+.4*hash(floor(b)); }
  else if(p==9){ vec2 q=floor(f*vec2(9.,9.)); float ln=step(.42,hash(vec2(q.x*.37+floor(q.y),floor(q.y+uT*3.)))); a*=.18+1.1*ln; }
  else if(p==10){ vec2 g=fract(f*3.), id=floor(f*3.); a*=1.-.34*min(step(g.x,.13)+step(g.y,.13),1.); a*=.92+.14*hash(id)+.3*step(.95,hash(id+3.)); }
  else if(p==11){ vec2 q=floor(f*18.); float h=hash(q), neb=vnoise(f*1.1+vec2(uT*.05,0.))*.6+vnoise(f*2.7-vec2(0.,uT*.04))*.4;
    a=a*(.25+1.5*floor(neb*5.+dz)/5.)+vec3(1.,.9,1.)*step(.972,h)*(.55+.75*sin(uT*1.7+h*400.)); }
  else if(p==12){ float l=vnoise(vec2(f.x*2.2+sin(uT*.4)*.3,f.y*2.6+uT*.9))*.6+vnoise(vec2(f.x*6.,f.y*5.+uT*1.7))*.4; l=floor(l*6.+dz)/6.; a=mix(vec3(.38,.02,.02),vec3(1.,.62,.16),smoothstep(.28,.78,l)); }
  else if(p==0){ a*=.84+.26*grime; }
  vec3 c;
  if(e>0.) c=a*(.35+e*(1.+uSurge*.35))*(1.-.9*dead(w)); else c=a*lightAt(w,n,dz)*2.1;
  gl_FragColor=vec4(c,1.);
}`;

export function makeUniforms() {
  return {
    uT: { value: 0 }, uMirror: { value: 1 }, uBelt: { value: 0 }, uTop: { value: 8 }, uSurge: { value: 0 }, uDark: { value: 999 },
    uRoom: { value: Array.from({ length: 10 }, () => new THREE.Vector4(1, 0.6, 0.3, 0)) },
    uSkyLight: { value: new THREE.Color(0x4a55a0) }, uStreetGlow: { value: new THREE.Color(0xa1336e) },
    uDL: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) },
    uDC: { value: Array.from({ length: 6 }, () => new THREE.Color(0, 0, 0)) }
  };
}
export function makeWorldMaterial(uniforms) {
  return new THREE.ShaderMaterial({ uniforms, vertexShader: WORLD_VERT, fragmentShader: WORLD_FRAG, vertexColors: true });
}

// ---- Wet street: asphalt, lane paint, puddles that mirror the tower ----------
export function makeStreetMaterial(uniforms) {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`
precision highp float; varying vec3 vW;
uniform sampler2D uRefl; uniform vec2 uRes; uniform float uReflOn,uGround,uWet;
${COMMON}
${LIGHTING}
void main(){
  vec3 w=vW; float dz=bayer(gl_FragCoord.xy); vec2 q=w.xz;
  float g=hash(floor(q*8.)), n=vnoise(q*.9), big=vnoise(q*.33+7.);
  bool walk=w.z<2.75||w.z>7.6;
  vec3 a=walk?vec3(.075,.07,.115):vec3(.034,.033,.058);
  int gk=int(uGround+.5); if(gk==1) a=walk?vec3(.085,.09,.13):vec3(.05,.055,.085); else if(gk==2) a=walk?vec3(.10,.105,.13):vec3(.045,.045,.06); else if(gk==3) a=vec3(.045,.055,.038)*(.6+.9*big);
  a*=gk==2?.92+.12*g:.72+.5*g;
  if(gk==1){ vec2 t=fract(q/vec2(1.6,1.2)); a*=1.-.5*max(step(t.x,.05),step(t.y,.06)); vec2 rv=abs(fract(q/vec2(1.6,1.2)+.5)-.5); a+=.05*step(max(rv.x,rv.y),.035); }
  else if(walk&&gk!=3){ vec2 t=fract(q/(gk==2?vec2(2.2,1.6):vec2(1.1,.8))); a*=1.-.45*max(step(t.x,gk==2?.02:.06),step(t.y,gk==2?.03:.08)); }
  float paint=0.;
  if(!walk&&gk!=3){ paint=step(abs(w.z-5.2),.07)*step(fract(w.x*.28),.55); paint=max(paint,step(abs(w.z-2.98),.05)); paint*=step(.35,g); a=mix(a,vec3(.55,.42,.16),paint*.8); }
  if(abs(w.z-2.75)<.07||abs(w.z-7.6)<.07) a=vec3(.13,.12,.18);
  vec3 c=a*lightAt(w,vec3(0,1,0),dz)*2.;
  // rain rings
  float rip=0.; for(int k=0;k<2;k++){ float kk=float(k); vec2 cell=floor(q*1.1+kk*3.7), fr=fract(q*1.1+kk*3.7)-.5; float t=fract(uT*.9+hash(cell+kk)); float r=length(fr*vec2(1.,1.3)); rip+=step(abs(r-t*.45),.03)*(1.-t)*step(hash(cell+kk+9.),uWet); }
  float wet=smoothstep(.30,.62,n*.6+big*.6)*(walk?.55:1.);
  wet=gk==2?.62:gk==1?wet*.45:wet*(.55+.45*uWet);
  if(uReflOn>.5){
    float jx=(vnoise(vec2(q.x*1.6,q.y*5.+uT*1.4))-.5)*7.*(1.-wet*.55)+rip*3.;
    vec2 uv=(gl_FragCoord.xy+vec2(floor(jx),floor(rip*4.)))/uRes;
    vec3 r=texture2D(uRefl,uv).rgb;
    c+=r*(.16+.62*wet);
  }
  c+=vec3(.18,.2,.34)*rip*.5*wet;
  c=mix(c,vec3(.016,.013,.036),smoothstep(8.,15.,w.z)*.8);
  gl_FragColor=vec4(c,1.);
}`
  });
}

// ---- Sky + three parallax skylines. The textures come from places.js ----------
export function makeSky() {
  const u = {
    uT: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uScroll: { value: 0 }, uPanX: { value: 0 }, uBase: { value: 60 },
    uTopC: { value: new THREE.Color() }, uMidC: { value: new THREE.Color() }, uHorC: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() }, uMoonC: { value: new THREE.Color() },
    uA: { value: null }, uB: { value: null }, uC: { value: null }, uKind: { value: 0 }, uSink: { value: 0 }, uFog: { value: 1 }, uBeams: { value: 1 },
    uMoon: { value: new THREE.Vector3(0.7, 0.74, 30) }, uFlash: { value: 0 }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: 'void main(){ gl_Position=vec4(position.xy,1.,1.); }',
    fragmentShader: /* glsl */`
precision highp float;
uniform float uT,uScroll,uPanX,uBase,uFlash,uKind,uSink,uFog,uBeams; uniform vec2 uRes; uniform vec3 uTopC,uMidC,uHorC,uDeep,uMoonC,uMoon;
uniform sampler2D uA,uB,uC;
${COMMON}
vec3 neon(float h){ return h<.17?vec3(1.,.56,.22):h<.36?vec3(1.,.78,.32):h<.56?vec3(.12,.95,.8):h<.74?vec3(.35,1.,.42):h<.91?vec3(1.,.16,.42):vec3(.72,.86,1.); }
void layer(inout vec3 col, sampler2D t, vec2 p, float base, vec3 body, vec3 haze, float hz, float glow){
  base-=uSink*250.; float y=p.y-base; if(y>=256.){ if(uKind<5.5||uKind>6.5) return; y=mod(y,20.)+230.; } float deep=clamp(-y/90.,0.,1.); if(y<0.) y=mod(y,38.)+4.;   // streets below keep going down
  vec4 s=texture2D(t,(vec2(floor(p.x),floor(y))+.5)/vec2(512.,256.)); if(s.a<.5) return;
  float fog=clamp(1.-y/150.,0.,1.); fog=floor(fog*6.+bayer(p))/6.;
  vec3 c=mix(body*(.35+s.r*1.5),haze*(.7+s.r*.6),clamp(hz+fog*.44,0.,1.));
  if(s.g>.02){ float id=hash(floor(p/3.)); float tw=id>.985?step(.5,fract(uT*(.5+id)+id*9.)):1.; c+=neon(s.b)*s.g*glow*tw; }
  col=c*(1.-deep*.6);
}
float ball(vec2 q, float R){ float r=length(q); return clamp(dot(normalize(vec3(q/R,sqrt(max(0.,1.-r*r/(R*R))))),normalize(vec3(-.55,.5,.66))),0.,1.); }
// What hangs over each district. q = from its centre, R = its size
void heaven(inout vec3 col, vec2 p, float g, float d, int k){
  vec2 mc=vec2(uMoon.x*uRes.x,uMoon.y*uRes.y-uScroll*.06); float R=uMoon.z; float up=1.-uSink; mc.y-=uSink*uRes.y*.95;
  if(k==0){ // cracked moon with a broken ring
    vec2 q=p-mc; float r=length(q); float halo=exp(-max(r-R,0.)/(R*.55)); col+=uMoonC*floor(halo*7.+d)/7.*.24;
    vec2 rq=mat2(.94,.34,-.34,.94)*q; float ring=abs(length(rq*vec2(1.,4.6))-R*1.75); bool front=rq.y<0.; float on=step(ring,3.2)*step(.16,hash(vec2(floor(atan(rq.y*4.6,rq.x)*22.),3.)));
    if(on>0.&&!front) col=mix(col,uMoonC*.8,.55);
    if(r<R){ float crat=vnoise(q*.13+4.)*.6+vnoise(q*.31)*.4; float sh=floor((ball(q,R)*1.1-.22*step(.55,crat))*5.+d)/5.; vec3 m=mix(uMidC*.9,uMoonC,clamp(sh,0.,1.)); float crack=step(abs(q.x*.5+q.y*.8-R*.32+vnoise(q*.2)*9.-4.),1.); col=mix(m,uMidC*.7,crack*.75)*.82; }
    if(on>0.&&front) col=mix(col,uMoonC*1.1,.8);
  } else if(k==1){ // harvest moon, huge, with smoke drifting across it
    R*=1.42; mc.y-=R*.36; vec2 q=p-mc; float r=length(q); float halo=exp(-max(r-R,0.)/(R*.6)); col+=mix(uHorC,uMoonC,.5)*floor(halo*7.+d)/7.*.42;
    if(r<R){ float crat=vnoise(q*.07+9.)*.65+vnoise(q*.19)*.35; float sh=floor((.62+.3*q.y/R-.24*step(.54,crat))*6.+d)/6.; col=mix(uHorC*.95,uMoonC*1.05,clamp(sh,0.,1.));
      float band=vnoise(vec2(p.x*.022+uT*.03,p.y*.16+3.)); col=mix(col,uMidC*1.1,.65*floor(smoothstep(.52,.74,band)*3.+d)/3.); }
  } else if(k==2){ // aurora over a thin crescent
    for(int i=0;i<3;i++){ float fi=float(i); float w=.50+fi*.13+(vnoise(vec2(p.x*.011+uT*.04+fi*9.,fi*3.+uT*.02))-.5)*.20+(vnoise(vec2(p.x*.045-uT*.06,fi*5.))-.5)*.05; float y=p.y/uRes.y-w; float b=smoothstep(0.,.02,y)*exp(-y*(6.-fi)); b*=.35+.8*vnoise(vec2(p.x*.14+uT*.25*(fi-1.),fi*7.)); b=floor(b*7.+d)/7.; col+=mix(vec3(.10,.95,.72),mix(vec3(.18,.5,1.),vec3(.62,.3,1.),clamp(y*4.,0.,1.)),clamp(y*5.+fi*.2,0.,1.))*b*.36*up; }
    vec2 q=p-mc; float r=length(q), rr=R*.72; col+=uMoonC*exp(-max(r-rr,0.)/(R*.5))*.10; if(r<rr&&length(q-vec2(rr*.42,rr*.3))>rr*.92) col=uMoonC*1.05;
  } else if(k==3){ // gas giant, two moons, and a launch every half minute
    R*=1.3; mc.y-=R*.2; vec2 q=p-mc; float r=length(q); float a=uT*.06; vec2 m1=q-vec2(cos(a)*R*1.75,sin(a)*R*.42), m2=q+vec2(cos(a*.6+1.)*R*2.3,-R*.9);
    col+=mix(uHorC,uMoonC,.4)*floor(exp(-max(r-R,0.)/(R*.45))*7.+d)/7.*.28; if(sin(a)>0.&&length(m1)<R*.13) col=uMoonC*.8;
    if(r<R){ float yb=q.y+sin(q.x*.05)*2.; float b=vnoise(vec2(yb*.17,3.))*.7+vnoise(vec2(q.x*.05-uT*.12,yb*.42))*.3; float spot=length((q-vec2(-R*.25,-R*.3))*vec2(1.,2.1)); vec3 m=mix(vec3(.72,.34,.26),uMoonC*1.05,floor(b*6.+d)/6.); m=mix(m,vec3(.85,.22,.2),step(spot,R*.24)*.8); float sh=floor((ball(q,R)*1.15+.05)*5.+d)/5.; col=m*clamp(sh,.10,1.)+uTopC*.5*(1.-sh); }
    if(sin(a)<=0.&&length(m1)<R*.13) col=uMoonC*(.5+.5*ball(m1,R*.13)); if(length(m2)<R*.09) col=uHorC*(.6+.7*ball(m2,R*.09));
    float u=fract(uT/28.); if(u<.62){ float ry=uBase+u*u*2.9*uRes.y, rx=floor(uRes.x*.2+u*u*uRes.x*.16); float back=ry-p.y; float px=floor(uRes.x*.2+pow(max(0.,(p.y-uBase)/(2.9*uRes.y)),1.)*uRes.x*.16);
      if(back>0.){ float w=1.+back*.035; float n=vnoise(vec2(p.x*.4,p.y*.12)); if(abs(p.x-px)<w+n*2.) col+=mix(vec3(1.,.72,.4),uHorC*.7,clamp(back*.02,0.,1.))*floor(exp(-back*.010)*5.+d)/5.*.7*up; } if(abs(p.x-rx)<2.&&abs(back)<3.) col=vec3(1.6,1.4,1.1); }
    float sT=floor(uT/4.3), su=fract(uT/4.3)*5.; vec2 so=vec2(hash(vec2(sT,1.)),.55+.4*hash(vec2(sT,2.)))*uRes; vec2 sv=p-so-vec2(su,-su*.5)*46.; float al=-dot(sv,vec2(.894,-.447)); if(su<1.4&&al>0.&&al<26.&&abs(dot(sv,vec2(.447,.894)))<.8) col+=vec3(.9,.95,1.2)*(1.-al/26.);
  } else if(k==4){ // the big striped sun
    R*=1.5; mc.y-=R*.42; vec2 q=p-mc; float r=length(q); col+=mix(uHorC,uMoonC,.3)*floor(exp(-max(r-R,0.)/(R*.55))*7.+d)/7.*.42;
    float gap=(R*.34-q.y)/R*5.2; bool cut=q.y<R*.34&&mod(q.y+floor(uT*2.5),9.)<gap; if(r<R&&!cut) col=mix(vec3(.82,.05,.30),vec3(1.,.58,.10),floor(clamp((q.y+R*.9)/(R*1.9),0.,1.)*10.+d)/10.)*.86;
  } else if(k==5){ // eclipse with a restless corona
    R*=1.2; vec2 q=p-mc; float r=length(q), an=atan(q.y,q.x); float ray=vnoise(vec2(an*4.5+20.,uT*.22))*.65+vnoise(vec2(an*11.+40.,uT*.4))*.35; float cor=exp(-max(r-R,0.)/(R*(.22+.75*ray*ray))); col+=mix(uHorC,uMoonC,cor)*floor(cor*7.+d)/7.*1.05;
    if(r<R) col=uTopC*.7+uMidC*.12*vnoise(q*.12); if(abs(r-R)<1.1) col=uMoonC*1.35; vec2 dq=q-vec2(-.68,.74)*R; col+=uMoonC*exp(-length(dq)*.35)*1.4;
  } else if(k==7){ // black hole
    R*=.92; vec2 q=p-mc; float r=length(q); vec2 rq=mat2(.95,.31,-.31,.95)*q; float e=length(rq*vec2(1.,4.2)), an=atan(rq.y*4.2,rq.x); col+=mix(uMidC,uMoonC,.35)*exp(-max(r-R,0.)/(R*.9))*.30;
    float sw=vnoise(vec2(an*3.+e*.06-uT*.55,e*.16))*.6+.5; float dk=smoothstep(R*2.75,R*1.25,e)*step(R*1.12,e)*sw; dk=floor(dk*7.+d)/7.; vec3 dc=mix(vec3(.95,.34,.16),uMoonC*1.35,clamp(dk*1.2,0.,1.))*dk*(1.1-.45*rq.x/(R*2.)); 
    if(rq.y>0.) col+=dc; float lens=exp(-abs(r-R*1.13)*.55); col+=uMoonC*floor(lens*5.+d)/5.*1.1; if(r<R) col=vec3(.004,.003,.01); if(rq.y<=0.) col=mix(col,dc*1.15,clamp(dk*1.6,0.,1.));
  }
}
void main(){
  vec2 p=floor(gl_FragCoord.xy); float d=bayer(p); int k=int(uKind+.5);
  float g=clamp((p.y-uBase*.6+uScroll*.05)/(uRes.y*.86),0.,1.);
  g=floor(g*20.+d)/20.;
  vec3 col=g<.40?mix(uHorC*1.12,mix(uHorC,uMidC,.72),g/.40):mix(mix(uHorC,uMidC,.72),uTopC,(g-.40)/.60);
  if(k!=6){ // stars: a few through the smog, thousands above it
    float many=k==7?.988:k==3?.994:.9975, low=k==7?.12:.4; float st=fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); if(st>many&&g>low) col+=vec3(.5,.55,.8)*(.35+.65*step(.3,fract(uT*.3+st*77.)))*(g-low+.1)*(k==7?1.3:1.);
    if(k==7){ float mw=vnoise(vec2(p.x*.02+p.y*.012,p.y*.02-p.x*.02))*.6+vnoise(p*.07)*.4; col+=mix(uHorC,vec3(.6,.2,.7),mw)*floor(smoothstep(.45,.85,mw)*5.+d)/5.*.22; }
  }
  heaven(col,p,g,d,k);
  // drifting smog banks
  float cl=vnoise(vec2(p.x*.016+uT*.018,p.y*.055))*.65+vnoise(vec2(p.x*.05-uT*.03,p.y*.12))*.35;
  cl=floor(smoothstep(.46,.86,cl)*4.+d)/4.; col=mix(col,mix(uHorC,uMidC,.45)*1.12,cl*.5*uFog*(1.-g*.6));
  if(k==6){ // cavern: a shaft of daylight from far above, and a roof of rock
    float hole=uRes.x*.70; float cone=abs(p.x-hole-(uRes.y-p.y)*.16)/(10.+(uRes.y-p.y)*.17); float ray=smoothstep(1.,.25,cone)*(.55+.45*vnoise(vec2((p.x-(uRes.y-p.y)*.16)*.16,uT*.12))); col+=uMoonC*floor(ray*6.+d)/6.*.30*(.4+.6*p.y/uRes.y);
    float sx=p.x+uPanX*.3; float drip=pow(vnoise(vec2(sx*.055,1.)),2.4)*uRes.y*.26+pow(vnoise(vec2(sx*.17,5.)),2.)*22.+vnoise(vec2(sx*.5,2.))*4.; float roof=uRes.y*.985-drip*smoothstep(4.,34.,abs(p.x-hole)+4.)+uSink*uRes.y*.4+uScroll*.03;
    if(p.y>roof){ float in1=p.y-roof; float rk=vnoise(vec2(sx*.09,p.y*.05))*.6+vnoise(vec2(sx*.3,p.y*.2))*.4; col=mix(uDeep*.8,uMidC*.75,floor(rk*5.+d)/5.)*(in1<2.?1.9:1.)*clamp(1.2-in1*.006,.35,1.); if(hash(floor(vec2(sx,p.y)/2.)+7.)>.9945) col=mix(uHorC,uMoonC,.4)*(.7+.6*sin(uT*1.4+p.x)); }
  }
  float px=p.x-floor(uPanX);
  layer(col,uA,vec2(px*1.+40.,p.y),uBase+30.-floor(uScroll*.10),mix(uDeep,uMidC,.62)*.72,mix(uMidC,uHorC,.40)*.74,.16,.70);
  // sky traffic between the skylines
  for(int i=0;i<4;i++){ float fi=float(i); float ly=uBase+66.+fi*27.-floor(uScroll*(.13+.02*fi)); float dir=mod(fi,2.)<.5?1.:-1.;
    if(abs(p.y-ly)<1.){ float tx=p.x*dir-uT*(9.+fi*5.); float c=floor(tx/23.); float f=mod(tx,23.); if(hash(vec2(c,fi))>.45){ if(f>17.&&f<19.) col=dir>0.?vec3(1.,.93,.7):vec3(1.,.2,.2); else if(f>9.&&f<=17.) col+=(dir>0.?vec3(.7,.5,.25):vec3(.6,.1,.14))*(f-9.)/16.; } } }
  layer(col,uB,vec2(px*1.+170.,p.y),uBase+12.-floor(uScroll*.18),mix(uDeep,uMidC,.45)*.85,mix(uMidC,uHorC,.22)*.62,.14,.95);
  // searchlights
  for(int i=0;i<2;i++){ float fi=float(i); vec2 o=vec2(uRes.x*(.16+.72*fi),uBase-uScroll*.18); vec2 v=p-o; float an=atan(v.x,v.y)-sin(uT*.17+fi*2.4)*.55; if(v.y>0.) col+=uMoonC*step(abs(an),.035)*max(0.,1.-length(v)/(uRes.y*.8))*.10*uBeams; }
  layer(col,uC,vec2(px*1.+300.,p.y),uBase-10.-floor(uScroll*.30),uDeep*.75,mix(uDeep,uMidC,.6)*.9,.02,1.25);
  col+=uFlash*vec3(.5,.55,.9)*(.35+.65*g);
  gl_FragColor=vec4(col,1.);
}`
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false; mesh.renderOrder = -100;
  return { mesh, u };
}

// ---- Additive glow quads, beams, shield dome, rain ---------------------------
export function makeGlowMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`varying vec2 vU; varying vec3 vC;
      void main(){ vU=uv*2.-1.; vC=instanceColor; vec4 c=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
      c.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz)); c.z+=.6; gl_Position=projectionMatrix*c; }`,
    fragmentShader: /* glsl */`precision highp float; varying vec2 vU; varying vec3 vC; ${COMMON}
      void main(){ float r=length(vU); float a=max(0.,1.-r); a=floor(a*a*5.+bayer(gl_FragCoord.xy))/5.; if(a<=0.) discard; gl_FragColor=vec4(vC*a,1.); }`
  });
}
export function makeShieldMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, 
    uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(0x5de0b8) }, uHit: { value: 0 }, uHitDir: { value: new THREE.Vector3(1, 0, 0) }, uOn: { value: 1 } },
    vertexShader: `varying vec3 vP,vV; void main(){ vP=position; vec4 m=modelViewMatrix*vec4(position,1.); vV=normalize(normalMatrix*normal); gl_Position=projectionMatrix*m; }`,
    fragmentShader: /* glsl */`precision highp float; varying vec3 vP,vV; uniform float uT,uHit,uOn; uniform vec3 uC,uHitDir; ${COMMON}
      void main(){ float d=bayer(gl_FragCoord.xy); float rr=length(vP.xy); float fr=smoothstep(.55,1.,rr), rim=smoothstep(.955,.985,rr);
        vec2 h=vec2(atan(vP.z,vP.x)*5.,vP.y*7.); h.x+=.5*mod(floor(h.y),2.); vec2 f=abs(fract(h)-.5); float cell=step(.42,max(f.x,f.y));
        float near=smoothstep(.72,1.,dot(normalize(vP),normalize(uHitDir)));
        float a=fr*fr*fr*.13+rim*.40+cell*(.010+.06*fr+uHit*near*.8)+uHit*near*.08+step(.985,fract(vP.y*1.3-uT*.12))*.12;
        a=floor(a*8.+d*.9)/8.*uOn; if(a<=0.) discard; gl_FragColor=vec4(uC*a,1.); }`
  });
}
export function makeRain(count, spanX, spanY) {
  const pos = [], seed = [];
  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * spanX, y = Math.random() * spanY, z = Math.random() < 0.6 ? 3 + Math.random() * 6 : -3 - Math.random() * 3, s = Math.random();
    pos.push(x, y, z, x, y, z); seed.push(0, s, 1, s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(seed, 2));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uY: { value: 0 }, uC: { value: new THREE.Color(0x7d8fd0) }, uSpan: { value: spanY }, uAmt: { value: 1 } },
    vertexShader: `attribute vec2 aS; uniform float uT,uY,uSpan,uAmt; varying float vA; void main(){ vec3 p=position; float v=16.+aS.y*9.; float y=mod(p.y-uT*v-uY,uSpan)+uY; p.y=y+aS.x*(.55+aS.y*.5); p.x+=-y*.09-aS.x*.05; vA=(.20+.5*aS.y)*(1.-aS.x*.7); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); if(fract(aS.y*17.)>uAmt) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `precision highp float; varying float vA; uniform vec3 uC; void main(){ gl_FragColor=vec4(uC*vA*.55,1.); }`
  });
  const m = new THREE.LineSegments(g, mat);
  m.frustumCulled = false;
  return m;
}

// ---- Post: bright-pass + blur, then the pixel-art composite ------------------
const FSQ_VERT = 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }';
export function makeBlurMaterial() {
  return new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { uS: { value: null }, uD: { value: new THREE.Vector2() }, uTh: { value: 0 } },
    vertexShader: FSQ_VERT,
    fragmentShader: `precision highp float; varying vec2 vU; uniform sampler2D uS; uniform vec2 uD; uniform float uTh;
      vec3 s(vec2 o){ vec3 c=min(texture2D(uS,vU+o).rgb,vec3(4.)); float l=max(c.r,max(c.g,c.b)); return uTh>0.?c*smoothstep(uTh,uTh+.7,l):c; }
      void main(){ vec3 c=s(vec2(0.))*.204; c+=(s(uD*1.4)+s(-uD*1.4))*.304; c+=(s(uD*3.3)+s(-uD*3.3))*.094; gl_FragColor=vec4(c,1.); }`
  });
}
export function makeCompositeMaterial() {
  return new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: {
      uS: { value: null }, uZ: { value: null }, uB1: { value: null }, uB2: { value: null }, uRes: { value: new THREE.Vector2() },
      uRange: { value: 100 }, uT: { value: 0 }, uHurt: { value: 0 }, uSurge: { value: 0 }, uShadow: { value: new THREE.Color(0x0b0a1c) }, uFlash: { value: 0 }, uCut: { value: 0 }
    },
    vertexShader: FSQ_VERT,
    fragmentShader: /* glsl */`
precision highp float; varying vec2 vU;
uniform sampler2D uS,uZ,uB1,uB2; uniform vec2 uRes; uniform float uRange,uT,uHurt,uSurge,uFlash,uCut; uniform vec3 uShadow;
${COMMON}
float z(vec2 o){ return texture2D(uZ,(gl_FragCoord.xy+o)/uRes).r*uRange; }
void main(){
  vec2 uv=gl_FragCoord.xy/uRes; vec3 c=texture2D(uS,uv).rgb; float d=bayer(gl_FragCoord.xy);
  float z0=z(vec2(0.)); bool sky=z0>uRange*.999;
  if(!sky){
    float l=z(vec2(-1,0)),r=z(vec2(1,0)),u=z(vec2(0,1)),b=z(vec2(0,-1));
    float far=max(max(l,r),max(u,b))-z0, near=z0-min(min(l,r),min(u,b));
    // crease: planes have zero curvature in an orthographic depth buffer
    float cx=l+r-2.*z0, cy=u+b-2.*z0; float cur=max(cx,cy), con=min(cx,cy);
    if(far>.55) c*=.34;                                 // silhouette
    else if(cur>.035&&near<.5) c=c*1.42+vec3(.012,.010,.022); // lit bevel
    else if(con<-.035&&near<.5) c*=.70;                 // inner corner
    float ao=0.; for(int i=0;i<6;i++){ float a=float(i)*1.047+d*1.; vec2 o=vec2(cos(a),sin(a))*(2.+3.*fract(float(i)*.37+d)); float dz=z0-z(floor(o)); ao+=clamp((dz-.06)*2.2,0.,1.)*step(dz,1.6); }
    c*=1.-.5*ao/6.;
  }
  c+=texture2D(uB1,uv).rgb*.55+texture2D(uB2,uv).rgb*.75;
  c*=1.+uSurge*.10;
  // filmic curve, then lift shadows toward ink violet so blacks never go grey
  c=c*1.12; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
  c=pow(clamp(c,0.,1.),vec3(1./2.2));
  vec2 v=uv-.5; float vig=dot(v,v); c*=1.-vig*.55;
  float lum=dot(c,vec3(.3,.59,.11));
  c=mix(uShadow+c*.86,c,smoothstep(.0,.42,lum));
  c=mix(vec3(lum),c,1.18);
  c=mix(c,vec3(.95,.16,.25),uHurt*(.10+vig*1.3));
  c+=uFlash*.25;
  // limited palette feel: few levels per channel with a light ordered dither
  c=floor(c*34.+d)/34.;
  gl_FragColor=vec4(c,sky?1.-uCut:1.);
}`
  });
}
