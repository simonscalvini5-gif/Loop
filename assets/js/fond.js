/* ==========================================================================
   LOOP — fond.js : fond animé de l'accueil (WebGL, noir et blanc)
   Quatre fonds au choix : attribut data-fond sur le <canvas> de l'accueil
   (« soie », « topo », « trame » ou « ondes »).
   - Calculé par la carte graphique : fluide et net à toutes les résolutions.
   - Un grain très fin évite l'effet « escalier » des dégradés.
   - Se met en pause quand l'accueil n'est plus visible.
   - Image fixe si l'appareil demande de réduire les animations.
   - Sans WebGL, le dégradé en CSS reste affiché à la place.
   ========================================================================== */
(function () {
  "use strict";
  var cv = document.querySelector("[data-fond]");
  if (!cv) return;
  var gl = cv.getContext("webgl", { antialias: false, premultipliedAlpha: false });
  if (!gl) return;
  gl.getExtension("OES_standard_derivatives");

  var COMMON = `precision highp float;uniform vec2 R;uniform float T;
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}vec2 mod289(vec2 x){return x-floor(x*(1./289.))*289.;}vec3 perm(vec3 x){return mod289(((x*34.)+1.)*x);}
float snoise(vec2 v){const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);vec2 i=floor(v+dot(v,C.yy));vec2 x0=v-i+dot(i,C.xx);
vec2 i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.);vec4 x12=x0.xyxy+C.xxzz;x12.xy-=i1;i=mod289(i);vec3 p=perm(perm(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));
vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.);m=m*m;m=m*m;vec3 x=2.*fract(p*C.www)-1.;vec3 h=abs(x)-.5;vec3 ox=floor(x+.5);vec3 a0=x-ox;
m*=1.79284291400159-.85373472095314*(a0*a0+h*h);vec3 g;g.x=a0.x*x0.x+h.x*x0.y;g.yz=a0.yz*x12.xz+h.yz*x12.yw;return 130.*dot(m,g);}
float fbm(vec2 p){float f=0.,a=.5;for(int i=0;i<5;i++){f+=a*snoise(p);p=p*2.02+vec2(1.7,9.2);a*=.5;}return f;}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float dither(vec2 p){return (hash(p+fract(T))-.5)/255.*2.;} // grain : supprime les bandes
float vig(vec2 uv){return smoothstep(1.45,.25,length(uv*vec2(.78,1.05)));}
vec3 tone(float c){c=clamp(c,0.,1.);c=c*c*(3.-2.*c)*.25+c*.75;c=pow(c,.9)*1.18;return vec3(clamp(c,0.,1.));} // contraste : noirs profonds, blancs francs
`;
  var FONDS = {
    verre: COMMON + `uniform vec3 M;
float L(vec2 p,float t){vec2 a=vec2(.62+.20*sin(t*.33),.06+.22*cos(t*.41));vec2 b=vec2(.36+.22*cos(t*.27),-.28+.16*sin(t*.37));vec2 c=vec2(.85+.10*sin(t*.5+1.),-.05+.25*sin(t*.29));
return exp(-dot(p-a,p-a)*5.5)*.85+exp(-dot(p-b,p-b)*9.)*.45+exp(-dot(p-c,p-c)*14.)*.3*(.6+.4*sin(t*.9));}
void main(){vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;float t=T*.55;float rib=R.y/11.;float x=gl_FragCoord.x/rib+.05*sin(T*.2);float lx=fract(x)-.5;
vec2 mp=(M.xy-.5*R)/R.y;float md=length(uv-mp);float hov=M.z*exp(-md*md*9.);
float sway=.006*sin(T*.6+uv.y*2.)+.004*sin(T*.37+uv.y*5.)+hov*.02*sin(uv.y*14.-T*2.);vec2 q=uv+vec2(lx*(.14+hov*.06)+sway,0.);
float l=L(q,t)+hov*.22*exp(-dot(q-mp,q-mp)*12.);float shade=1.-.6*pow(abs(lx)*2.,2.);float hi=exp(-pow((lx+.28)*10.,2.))*.3*l;
float c=l*shade+hi+.01;float mask=smoothstep(.0,.45,uv.x);c*=mask*.75;c*=vig(uv);gl_FragColor=vec4(tone(c)+dither(gl_FragCoord.xy),1.);}`,
    soie: COMMON + `float f3(vec2 p){float f=0.,a=.5;for(int i=0;i<3;i++){f+=a*snoise(p);p=p*1.9+vec2(1.7,9.2);a*=.5;}return f;}
float H(vec2 p,float t){vec2 q=vec2(f3(p+vec2(0.,t)),f3(p+vec2(5.2,1.3)-t*.8));return f3(p+1.6*q+vec2(t*.3,-t*.2));}
void main(){vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;float t=T*.05;vec2 p=uv*.75;float h=H(p,t);float e=.003;
vec2 g=vec2(H(p+vec2(e,0.),t)-h,H(p+vec2(0.,e),t)-h)/e;vec3 n=normalize(vec3(-g*.35,1.));
float d=max(dot(n,normalize(vec3(-.5,.55,.65))),0.);float sp=pow(max(dot(reflect(-normalize(vec3(-.3,.5,.8)),n),vec3(0.,0.,1.)),0.),28.);
float c=.02+.16*d*d+.55*sp+.06*smoothstep(-.3,.6,h);c*=vig(uv);gl_FragColor=vec4(tone(c)+dither(gl_FragCoord.xy),1.);}`,    topo: COMMON + `void main(){vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;float t=T*.05;float h=fbm(uv*1.1+vec2(t,-t*.6))+.35*snoise(uv*.5-t);
float k=h*11.;float w=fwidth(k);float dk=abs(fract(k-.5)-.5);float line=1.-smoothstep(0.,w*1.2,dk);
float k5=k/5.;float w5=fwidth(k5);float d5=abs(fract(k5-.5)-.5);float major=1.-smoothstep(0.,w5*1.6,d5);
float c=.025+line*.22+major*.5;c*=vig(uv);gl_FragColor=vec4(tone(c)+dither(gl_FragCoord.xy),1.);}`,    trame: COMMON + `void main(){float cell=R.y/95.;vec2 g=gl_FragCoord.xy/cell;vec2 id=floor(g),f=fract(g)-.5;vec2 p=(id*cell-.5*R)/R.y;float t=T*.35;
float v=.5+.5*sin(length(p-vec2(.35*sin(t*.4),.2*cos(t*.3)))*9.-t*2.)*.6+.5*fbm(p*1.4+t*.15);v=clamp(v,0.,1.);float r=.06+.38*v*v;
float d=length(f);float aa=fwidth(d);float dot1=1.-smoothstep(r-aa,r+aa,d);float c=dot1*(.1+.75*v);c*=vig(p);gl_FragColor=vec4(tone(c)+dither(gl_FragCoord.xy),1.);}`,    ondes: COMMON + `void main(){vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;float t=T*.25;float c=0.;
for(int i=0;i<26;i++){float fi=float(i);float y=-.55+fi*.042;float off=.10*(snoise(vec2(uv.x*1.2+t*.4+fi*.07,fi*.31+t*.2))*.7+.3*snoise(vec2(uv.x*2.6-t*.3,fi*.5)))+.05*sin(uv.x*3.+t+fi*.4);
float d=abs(uv.y-y-off);float w=1.2/R.y;c+=(1.-smoothstep(w*.5,w*2.2,d))*(.35+.65*smoothstep(.6,-.2,abs(uv.x+.1*sin(t+fi))));
c+=exp(-d*R.y*.12)*.05;}
c*=vig(uv);gl_FragColor=vec4(tone(min(c,1.))+dither(gl_FragCoord.xy),1.);}`
  };
  var mode = FONDS[cv.getAttribute("data-fond")] ? cv.getAttribute("data-fond") : "soie";

  function shader(type, code) {
    var s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  }
  var vs = shader(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}");
  var fs = shader(gl.FRAGMENT_SHADER, "#extension GL_OES_standard_derivatives : enable\n" + FONDS[mode]);
  if (!vs || !fs) return;
  var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var uR = gl.getUniformLocation(pr, "R"), uT = gl.getUniformLocation(pr, "T");
  var uM = gl.getUniformLocation(pr, "M");

  // Souris : une lueur douce suit le pointeur et les cannelures se déforment
  // à peine autour. Le point suit en retard (lissage) pour rester discret.
  var mouse = { x: 0, y: 0, tx: 0, ty: 0, a: 0, ta: 0 };
  var host = cv.parentElement;
  host.addEventListener("pointermove", function (e) {
    var r = cv.getBoundingClientRect();
    mouse.tx = (e.clientX - r.left) / r.width * cv.width;
    mouse.ty = (1 - (e.clientY - r.top) / r.height) * cv.height;
    if (mouse.a === 0) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
    mouse.ta = e.pointerType === "mouse" ? 1 : 0;
  });
  host.addEventListener("pointerleave", function () { mouse.ta = 0; });

  // Résolution : nette mais raisonnable (les fonds sont doux, inutile de calculer chaque pixel en 3x)
  function size() {
    var d = Math.min(window.devicePixelRatio || 1, window.innerWidth < 760 ? 1 : 1.5);
    cv.width = Math.round(cv.clientWidth * d); cv.height = Math.round(cv.clientHeight * d);
    gl.viewport(0, 0, cv.width, cv.height);
  }
  size(); window.addEventListener("resize", size);
  cv.classList.add("is-on");                       // masque le dégradé CSS de secours

  function draw(ms) {
    mouse.x += (mouse.tx - mouse.x) * 0.06; mouse.y += (mouse.ty - mouse.y) * 0.06; mouse.a += (mouse.ta - mouse.a) * 0.04;
    gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, ms / 1000 + 4);
    if (uM) gl.uniform3f(uM, mouse.x, mouse.y, mouse.a);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  window.__fond = draw;                            // utilisé pour produire les vidéos de démonstration

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { draw(0); return; }
  var visible = true, running = false;
  function loop(t) { if (!visible) { running = false; return; } draw(window.__clock != null ? window.__clock : t); requestAnimationFrame(loop); }
  function start() { if (!running) { running = true; requestAnimationFrame(loop); } }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) start(); }).observe(cv);
  }
  start();
})();
