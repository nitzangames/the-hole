import * as THREE from 'three';

const VERSION = '0.1.5';
document.getElementById('version').textContent = 'v' + VERSION;

const canvas = document.getElementById('game');
const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ad6ff);
scene.add(new THREE.AmbientLight(0xffffff, 0.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.05);
sun.position.set(8, 16, 6); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25 });
sun.shadow.camera.updateProjectionMatrix();
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60),
  new THREE.MeshStandardMaterial({ color: 0x7ec850, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
scene.add(ground);

const hole = new THREE.Group();
const disc = new THREE.Mesh(new THREE.CircleGeometry(1.3, 48),
  new THREE.MeshBasicMaterial({ color: 0x05060a }));
disc.rotation.x = -Math.PI / 2; disc.position.y = 0.02; hole.add(disc);
scene.add(hole);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
camera.position.set(0, 14, 12); camera.lookAt(0, 0, 0);

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.floor(w * Math.min(devicePixelRatio, 2)) ||
      canvas.height !== Math.floor(h * Math.min(devicePixelRatio, 2))) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
}
function frame() { requestAnimationFrame(frame); resize(); renderer.render(scene, camera); }
frame();
