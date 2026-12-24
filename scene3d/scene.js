// AM.Digital · le mur de pixels.
// Un seul objet 3D traverse l'accueil : les pixels du logo, devenus cubes. Il forme le monogramme, se retourne pour
// montrer chaque réalisation, puis dessine une bulle de message devant le contact.
// 1 unité 3D = 1 pixel d'écran : le mur se cale exactement sur les <figure data-mur> de la page.
import { WebGLRenderer, Scene, PerspectiveCamera, InstancedBufferGeometry, InstancedBufferAttribute, BoxGeometry, ShaderMaterial, Mesh,
  Texture, Vector2, LinearMipmapLinearFilter, LinearFilter, NoColorSpace, LinearSRGBColorSpace } from 'three';

const racine = document.documentElement;
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const eco = navigator.connection && navigator.connection.saveData;
let choix = null; try { choix = localStorage.getItem('am-3d'); } catch { /* stockage refusé */ }
const voulu = choix ? choix === '1' : !calme && !eco; // le choix du visiteur passe avant le réglage de son appareil
const toile = document.getElementById('mur');
const figures = [...document.querySelectorAll('[data-mur]')];
if (toile && figures.length && voulu) demarrer();

function demarrer() {
  let rendu;
  try {
    rendu = new WebGLRenderer({ canvas: toile, antialias: true, alpha: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  } catch (e) { console.warn("3D", e); return; } // pas de 3D possible : les images de la page restent affichées
  rendu.outputColorSpace = LinearSRGBColorSpace;
  rendu.setClearColor(0x000000, 0);

  const petit = innerWidth < 860, N = petit ? 28 : 38;
  const scene = new Scene(), cam = new PerspectiveCamera(28, 1, 10, 9000);

  // ---------- les cubes ----------
  const boite = new BoxGeometry(1, 1, 1);
  const geo = new InstancedBufferGeometry(); geo.index = boite.index;
  for (const k of ['position', 'normal', 'uv']) geo.setAttribute(k, boite.attributes[k]);
  const cel = new Float32Array(N * N * 2), al = new Float32Array(N * N * 4);
  for (let i = 0, y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    cel[i * 2] = (x + 0.5) / N; cel[i * 2 + 1] = (y + 0.5) / N;
    for (let k = 0; k < 4; k++) al[i * 4 + k] = Math.random();
  }
  geo.setAttribute('aCel', new InstancedBufferAttribute(cel, 2)); geo.setAttribute('aAl', new InstancedBufferAttribute(al, 4)); geo.instanceCount = N * N;
  const vide = texture(null, 4, 4, (c) => { c.clearRect(0, 0, 4, 4); });
  const u = {
    uN: { value: N }, uTaille: { value: new Vector2(400, 500) }, uP: { value: 0 }, uA: { value: vide }, uB: { value: vide },
    uRelA: { value: 0 }, uRelB: { value: 0 }, uAsm: { value: 0 }, uT: { value: 0 }, uSouris: { value: new Vector2(9e3, 9e3) }, uForce: { value: 0 }, uJeu: { value: 0.06 },
  };
  const mat = new ShaderMaterial({ uniforms: u, vertexShader: `
    attribute vec2 aCel; attribute vec4 aAl;
    uniform float uN,uP,uRelA,uRelB,uAsm,uT,uForce,uJeu; uniform vec2 uTaille,uSouris; uniform sampler2D uA,uB;
    varying vec2 vUvA,vUvB,vF; varying vec3 vNo,vPos; varying float vFace; varying vec3 vTeinte;
    float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
    mat3 rotY(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
    mat3 rotX(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
    void main(){
      vec2 cell=uTaille/uN; float c=min(cell.x,cell.y);
      vec4 a=textureLod(uA,aCel,3.5), b=textureLod(uB,aCel,3.5);
      // retournement en vague, du bas à gauche vers le haut à droite, comme la trajectoire du logo
      float d=aCel.x*.55+aCel.y*.3+aAl.x*.15;
      float p=clamp(uP*2.1-d*1.1,0.,1.); p=p*p*(3.-2.*p);
      float pic=sin(3.14159265*p);
      float ici=mix(smoothstep(.12,.5,a.a),smoothstep(.12,.5,b.a),smoothstep(.35,.65,p));
      float rel=mix(lum(a.rgb)*a.a*uRelA,lum(b.rgb)*b.a*uRelB,p)*c;
      vec3 centre=vec3((aCel-.5)*uTaille,0.);
      // vague sous le pointeur
      float dist=length(centre.xy-uSouris); float v=exp(-dist*dist/(c*c*26.))*uForce;
      // assemblage : chaque cube arrive de loin
      float q=clamp(uAsm*1.7-aAl.y*.7,0.,1.); q=1.-pow(1.-q,4.);
      vec3 loin=vec3((aAl.x-.35)*uTaille.x*2.6,(aAl.z-.2)*uTaille.y*1.9,(aAl.w-.35)*1100.);
      float ech=(1.-uJeu)*ici*mix(.35,1.,q)*(1.-pic*.22);
      vec3 pos=position*vec3(cell*ech,(c*1.6+rel)*ici*mix(.35,1.,q));
      pos.z+=rel*.5;
      mat3 m=rotY(3.14159265*p+(1.-q)*(aAl.x-.5)*9.)*rotX((1.-q)*(aAl.z-.5)*9.+v*.35);
      pos=m*pos; pos+=centre+loin*(1.-q);
      pos.z+=pic*c*(3.+aAl.w*9.)+v*c*3.4+sin(uT*.9+aCel.x*7.+aCel.y*5.)*c*(uJeu>.001?.12:0.);
      vNo=normalize(mat3(modelMatrix)*(m*normal));
      vFace=normal.z; vF=uv;
      vUvA=aCel+(uv-.5)/uN; vUvB=aCel+(vec2(1.-uv.x,uv.y)-.5)/uN;
      vUvB.x=aCel.x+(uv.x-.5)/uN;
      vTeinte=mix(mix(vec3(.4,0.,.29),a.rgb,a.a),mix(vec3(.4,0.,.29),b.rgb,b.a),step(.5,p));
      vec4 w=modelMatrix*vec4(pos,1.); vPos=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;
    }`, fragmentShader: `
    uniform sampler2D uA,uB; uniform float uJeu;
    varying vec2 vUvA,vUvB,vF; varying vec3 vNo,vPos,vTeinte; varying float vFace;
    void main(){
      vec3 n=normalize(vNo), cle=normalize(vec3(.45,.6,.9)), contre=normalize(vec3(-.8,-.1,.25));
      vec4 A=texture2D(uA,vUvA), B=texture2D(uB,vUvB); vec3 col;
      if(vFace>.5) col=mix(vTeinte*.7,A.rgb,A.a); else if(vFace<-.5) col=mix(vTeinte*.7,B.rgb,B.a);
      else col=vTeinte*.62+vec3(.12,.07,.01);
      float l=max(dot(n,cle),0.), r=max(dot(n,contre),0.);
      float face=step(.5,abs(vFace));
      vec3 vue=normalize(cameraPosition-vPos); float sp=pow(max(dot(reflect(-cle,n),vue),0.),28.);
      col*=mix(.5+.75*l,.72+.32*l,face);
      col+=vec3(.95,.74,.1)*(r*.16+sp*.10*(1.-face*.6));
      vec2 e=min(vF,1.-vF); float bord=1.-smoothstep(0.,.07,min(e.x,e.y));
      col+=bord*face*min(uJeu,.06)*.9;
      gl_FragColor=vec4(col,1.);
    }` });
  const mur = new Mesh(geo, mat); mur.frustumCulled = false; scene.add(mur);

  // ---------- pixels or qui flottent en profondeur ----------
  const NP = petit ? 10 : 42, gp = new InstancedBufferGeometry(); gp.index = boite.index;
  gp.setAttribute('position', boite.attributes.position); gp.setAttribute('normal', boite.attributes.normal);
  const alp = new Float32Array(NP * 4); for (let i = 0; i < alp.length; i++) alp[i] = Math.random();
  gp.setAttribute('aAl', new InstancedBufferAttribute(alp, 4)); gp.instanceCount = NP;
  const up = { uT: u.uT, uEcran: { value: new Vector2(1, 1) }, uDef: { value: 0 }, uVis: { value: 0 } };
  const poussiere = new Mesh(gp, new ShaderMaterial({ uniforms: up, vertexShader: `
    attribute vec4 aAl; uniform float uT,uDef,uVis; uniform vec2 uEcran; varying vec3 vN; varying float vB;
    void main(){
      float z=mix(-1700.,120.,aAl.z), pf=1.+max(-z,0.)/1500.;
      float a=uT*(.12+aAl.w*.25)+aAl.x*6.28; float c=cos(a),s=sin(a);
      mat3 m=mat3(c,0.,-s,0.,1.,0.,s,0.,c)*mat3(1.,0.,0.,0.,c,s,0.,-s,c);
      vec3 p=m*(position*mix(5.,20.,aAl.w*aAl.w)*uVis);
      vec2 o=vec2(fract(aAl.x+uT*.006),fract(aAl.y+uT*.012+uDef*(.25+aAl.z*.5)))-.5;
      p+=vec3(o*uEcran*1.35*pf,z); vN=m*normal; vB=aAl.x; 
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`, fragmentShader: `varying vec3 vN; varying float vB;
    void main(){ float l=max(dot(normalize(vN),normalize(vec3(.45,.6,.9))),0.); vec3 c=vB>.35?vec3(.945,.737,.094):vec3(.48,.1,.37); gl_FragColor=vec4(c*(.3+.85*l),1.); }` }));
  poussiere.frustumCulled = false; scene.add(poussiere);

  // ---------- textures ----------
  function texture(src, w, h, dessin) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; dessin(cv.getContext('2d'), src);
    const t = new Texture(cv); t.colorSpace = NoColorSpace; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true;
    t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  const etapes = figures.map((f, i) => ({
    f, i, sec: f.closest('section'), rel: +f.dataset.relief || 0, ry: (+f.dataset.angle || 0) * Math.PI / 180, ratio: 1, tex: null, jeu: f.hasAttribute('data-lisse') ? 0 : 0.06, fin: f.hasAttribute('data-mur-fin'),
  }));
  const max = petit ? 720 : 1100;
  async function charger(e) {
    if (e.promesse) return e.promesse;
    return (e.promesse = (async () => {
      if (e.f.dataset.nombre) {
        try { await document.fonts.load('900 200px Montserrat'); } catch { /* police de secours */ }
        const w = 1100, h = 460; e.ratio = w / h;
        e.tex = texture(null, w, h, (c) => {
          c.clearRect(0, 0, w, h);
          let t = 420; c.font = `900 ${t}px Montserrat,sans-serif`; t = Math.min(400, t * (w * 0.97) / c.measureText(e.f.dataset.nombre).width);
          c.font = `900 ${t}px Montserrat,sans-serif`; c.fillStyle = '#f1bc18'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e.f.dataset.nombre, w / 2, h / 2 + t * 0.04);
        });
      } else {
        const im = new Image(); im.src = e.f.dataset.mur; await im.decode();
        const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
        const cadre = +e.f.dataset.cadre || w / h, H2 = Math.round(w / cadre); // marge éventuelle autour de l'image
        e.ratio = cadre; e.tex = texture(im, w, H2, (c, s) => c.drawImage(s, 0, (H2 - h) / 2, w, h));
      }
      rendu.initTexture(e.tex);
    })().catch(() => { e.tex = vide; }));
  }

  // ---------- mesures ----------
  const suite = etapes.filter((e) => !e.fin), final = etapes.find((e) => e.fin);
  let L = 1, H = 1, dpr = Math.min(devicePixelRatio || 1, petit ? 1.75 : 1.6);
  function mesurer() {
    L = racine.clientWidth; H = toile.clientHeight || innerHeight;
    rendu.setPixelRatio(dpr); rendu.setSize(L, H, false);
    cam.aspect = L / H; cam.position.z = H / 2 / Math.tan(cam.fov * Math.PI / 360); cam.updateProjectionMatrix();
    up.uEcran.value.set(L, H);
    const y0 = scrollY;
    for (const e of etapes) {
      const s = e.sec.getBoundingClientRect(), cadre = e.f.closest('.fixe') || e.sec, c = cadre.getBoundingClientRect(), r = e.f.getBoundingClientRect();
      e.haut = s.top + y0; e.bas = s.bottom + y0;
      e.x = r.left + r.width / 2 - L / 2; e.repos = r.top - c.top + r.height / 2; e.lx = r.width; e.ly = r.height; e.abs = r.top + y0 + r.height / 2;
    }
  }
  const cadrer = (e) => { const w = Math.min(e.lx, e.ly * e.ratio); return [w, w / e.ratio]; };

  // ---------- boucle ----------
  const borne = (x) => Math.min(1, Math.max(0, x)), mix = (a, b, k) => a + (b - a) * k, doux = (x) => x * x * (3 - 2 * x);
  let sx = 0, sy = 0, tx = 0, ty = 0, sf = 0, tf = 0, pl = 0, asm = 0, pret = false, dern = 0, lents = 0, vus = 0;
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; tx = e.clientX; ty = e.clientY; tf = 1; }, { passive: true });
  racine.addEventListener('pointerleave', () => { tf = 0; });

  function image(t) {
    requestAnimationFrame(image);
    if (document.hidden) return;
    const dt = Math.min(0.05, (t - dern) / 1000 || 0.016), brut = t - dern; dern = t;
    const y = scrollY, derniere = suite[suite.length - 1];
    const zoneFin = final && y + H > final.haut, zoneSuite = y < derniere.bas;
    if (!zoneFin && !zoneSuite) { if (toile.style.visibility !== 'hidden') toile.style.visibility = 'hidden'; return; }
    toile.style.visibility = 'visible';
    // trop lent : on baisse la finesse plutôt que la fluidité
    if (pret && vus++ > 40 && brut < 400) { lents = brut > 30 ? lents + 1 : Math.max(0, lents - 1); if (lents > 25 && dpr > 0.85) { dpr = Math.max(0.8, dpr - 0.3); lents = 0; vus = 0; rendu.setPixelRatio(dpr); rendu.setSize(L, H, false); } }

    const k = 1 - Math.exp(-dt * 7);
    sx = mix(sx, tx, k); sy = mix(sy, ty, k); sf = mix(sf, tf, k * 0.6);
    u.uT.value += dt; up.uDef.value = y / H * 0.35; up.uVis.value = mix(up.uVis.value, 1, k * 0.2);
    const pxs = tf ? (sx / L - 0.5) * 2 : 0, pys = tf ? (sy / H - 0.5) * 2 : 0;

    let cx, cy, w, h, ry;
    if (zoneFin && !zoneSuite) {
      const [a, b] = cadrer(final); w = a; h = b; cx = final.x; cy = final.abs - y; ry = final.ry;
      u.uA.value = u.uB.value = final.tex || vide; u.uP.value = 0; u.uRelA.value = u.uRelB.value = final.rel; u.uJeu.value = final.jeu;
      const but = borne((H * 1.02 - (cy - h / 2)) / (H * 0.62)); u.uAsm.value = mix(u.uAsm.value, final.tex ? but : 0, k);
    } else {
      let pos = 0;
      for (let i = 0; i < suite.length - 1; i++) { const d = suite[i].bas - H, f = suite[i + 1].haut; pos += borne((y - d) / Math.max(1, f - d)); }
      pl = Math.abs(pl - pos) > 1.5 ? pos : mix(pl, pos, 1 - Math.exp(-dt * 9)); if (Math.abs(pl - pos) < 0.0004) pl = pos;
      const i = Math.min(suite.length - 1, Math.floor(pl)), A = suite[i], B = suite[Math.min(suite.length - 1, i + 1)], p = pl - i, e = doux(p);
      const [wa, ha] = cadrer(A), [wb, hb] = cadrer(B);
      w = mix(wa, wb, e); h = mix(ha, hb, e); cx = mix(A.x, B.x, e); cy = mix(A.repos, B.repos, e); ry = mix(A.ry, B.ry, e);
      cy -= Math.max(0, y - (derniere.bas - H)); // le mur repart avec la dernière étape
      u.uA.value = A.tex || vide; u.uB.value = B.tex || A.tex || vide; u.uP.value = p; u.uRelA.value = A.rel; u.uRelB.value = B.rel; u.uJeu.value = Math.max(mix(A.jeu, B.jeu, p), 0.07 * Math.sin(Math.PI * p));
      if (A.tex) asm = Math.min(1, asm + dt / 2.1); u.uAsm.value = asm;
    }
    mur.position.set(cx, H / 2 - cy, 0); mur.rotation.set(pys * 0.07, ry + pxs * 0.1, 0);
    u.uTaille.value.set(w, h); u.uSouris.value.set(sx - L / 2 - cx, cy - sy); u.uForce.value = sf * u.uAsm.value;
    cam.position.x = pxs * 26; cam.position.y = -pys * 18;
    rendu.render(scene, cam);
    if (!pret) { pret = true; racine.classList.add('en-3d'); }
  }

  toile.addEventListener('webglcontextlost', () => { racine.classList.remove('en-3d'); toile.remove(); });
  mesurer(); addEventListener('resize', mesurer); addEventListener('load', mesurer);
  new ResizeObserver(mesurer).observe(document.body);
  charger(suite[0]).then(() => {
    requestAnimationFrame((t) => { dern = t; image(t); });
    etapes.slice(1).reduce((a, e) => a.then(() => charger(e)), Promise.resolve());
  });
}
