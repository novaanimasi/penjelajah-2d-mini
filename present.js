// present.js - menampilkan kanvas pixel-art lewat Three.js (OrthographicCamera + CanvasTexture, filter Nearest
// agar piksel tajam) dan memenuhi seluruh layar. Urutan pemuatan Three.js:
// vendor/three.module.js (lokal) -> CDN jsDelivr -> kanvas 2D biasa (cadangan).
const THREE_URLS = ['../vendor/three.module.js', 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'];

// Ukuran layar logis mengikuti jendela: tiap piksel game = S piksel layar (bilangan bulat -> tajam).
function fit() {
  const iw = Math.max(1, innerWidth), ih = Math.max(1, innerHeight);
  const S = Math.max(2, Math.ceil(iw / 700), Math.ceil(ih / 460), Math.round(Math.min(iw / 300, ih / 190)));
  return { s: S, w: Math.ceil(iw / S), h: Math.ceil(ih / S) };
}

// Batas waktu per sumber: kalau lambat/nyangkut (mis. internet lemot saat coba CDN),
// jangan biarkan game macet selamanya di layar hitam — lanjut ke sumber berikutnya.
function importWithTimeout(url, ms) {
  return Promise.race([
    import(/* @vite-ignore */ /* webpackIgnore: true */ url),
    new Promise((_, rej) => setTimeout(() => rej(new Error('timeout ' + ms + 'ms')), ms)),
  ]);
}

export async function createPresenter(source, host, onResize) {
  let THREE = null, from = '';
  for (const url of THREE_URLS) {
    const isLocal = !/^https?:/.test(url);
    try { THREE = await importWithTimeout(url, isLocal ? 4000 : 6000); from = url; break; }
    catch (e) { console.warn('[game] Three.js tidak termuat dari', url, e && e.message); }
  }
  let last = { s: 0, w: 0, h: 0 };
  const changed = (f) => f.s !== last.s || f.w !== last.w || f.h !== last.h;

  if (THREE) {
    try {
      const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x0b0d1a, 1);
      const scene = new THREE.Scene();
      const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
      cam.position.z = 1;
      const mat = new THREE.MeshBasicMaterial({ toneMapped: false });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      scene.add(mesh);
      host.appendChild(renderer.domElement);
      let tex = null;
      const resize = () => {
        const f = fit();
        if (!changed(f)) return;
        last = f;
        onResize(f.w, f.h, f.s); // ubah ukuran kanvas sumber dulu
        if (tex) tex.dispose();
        tex = new THREE.CanvasTexture(source);
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.generateMipmaps = false;
        tex.colorSpace = THREE.SRGBColorSpace;
        mat.map = tex; mat.needsUpdate = true;
        mesh.geometry.dispose();
        mesh.geometry = new THREE.PlaneGeometry(f.w, f.h);
        cam.left = -f.w / 2; cam.right = f.w / 2; cam.top = f.h / 2; cam.bottom = -f.h / 2;
        cam.updateProjectionMatrix();
        renderer.setSize(f.w * f.s, f.h * f.s, true);
      };
      resize();
      console.info('[game] Render: Three.js (' + from + ') r' + (THREE.REVISION || '?'));
      return {
        kind: 'three',
        resize,
        present() { tex.needsUpdate = true; renderer.render(scene, cam); },
        dispose() { if (tex) tex.dispose(); mat.dispose(); mesh.geometry.dispose(); renderer.dispose(); renderer.domElement.remove(); },
      };
    } catch (e) { console.warn('[game] WebGL gagal, pakai kanvas 2D biasa:', e); }
  }
  console.info('[game] Render: kanvas 2D (cadangan)');
  host.appendChild(source);
  const resize = () => {
    const f = fit();
    if (!changed(f)) return;
    last = f;
    onResize(f.w, f.h, f.s);
    source.style.width = f.w * f.s + 'px';
    source.style.height = f.h * f.s + 'px';
  };
  resize();
  return { kind: '2d', resize, present() {}, dispose() { source.remove(); } };
}
