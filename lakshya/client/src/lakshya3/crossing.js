import * as THREE from 'three';

/**
 * Waterline crossing composite.
 *
 * Technique (a visual approximation, not physically exact split-water rendering): while the
 * camera is within LENS metres of the surface, the scene is rendered twice per frame: once in
 * the air medium and once in the water medium, each into a half-float target. A full-screen
 * pass then picks, per pixel, which render to show by testing whether the point LENS metres
 * along that pixel's view ray lies above or below a gently animated water height. This acts
 * like a half-submerged dome port in front of the lens: the split line slides across the
 * screen as the camera descends. The pass adds a dark meniscus band with a bright rim, a
 * refraction wobble on the underwater side and a small lens offset at the line. Outside
 * that band the scene renders once, directly to the screen.
 */
export const LENS = 0.55;
const SCALE = 0.75;

export function createCrossing(renderer, samples) {
  const size = new THREE.Vector2();
  const params = { type: THREE.HalfFloatType, samples };
  let rtAir = null;
  let rtWater = null;

  const material = new THREE.ShaderMaterial({
    uniforms: {
      tAir: { value: null },
      tWater: { value: null },
      uInvProj: { value: new THREE.Matrix4() },
      uCamWorld: { value: new THREE.Matrix4() },
      uTime: { value: 0 },
      uLens: { value: LENS },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D tAir; uniform sampler2D tWater;
      uniform mat4 uInvProj; uniform mat4 uCamWorld; uniform float uTime; uniform float uLens;
      varying vec2 vUv;
      void main() {
        vec4 v = uInvProj * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
        vec3 dir = normalize(v.xyz / v.w);
        vec3 p = (uCamWorld * vec4(dir * uLens, 1.0)).xyz;
        float h = 0.03 * sin(p.x * 2.3 + uTime * 2.1) + 0.022 * sin(p.z * 3.1 - uTime * 1.7) + 0.012 * sin((p.x + p.z) * 7.0 + uTime * 3.3);
        float d = p.y - h;                            // > 0: this pixel looks through air
        float air = smoothstep(-0.006, 0.006, d);
        float band = exp(-abs(d) * 55.0);
        vec2 wob = vec2(sin(vUv.y * 38.0 + uTime * 2.6), cos(vUv.x * 29.0 - uTime * 2.2)) * 0.0024;
        vec3 a = texture2D(tAir, vUv + vec2(0.0, band * 0.008)).rgb;
        vec3 w = texture2D(tWater, vUv + wob * (1.0 - air) - vec2(0.0, band * 0.01)).rgb;
        vec3 col = mix(w, a, air);
        col = mix(col, col * 0.45 + vec3(0.03, 0.09, 0.1), band * 0.75);      // meniscus shadow
        col += vec3(0.85, 1.0, 1.0) * exp(-abs(d - 0.003) * 420.0) * 0.45;      // bright rim
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false,
    depthWrite: false,
  });
  const quadScene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  quadScene.add(quad);
  const quadCam = new THREE.OrthographicCamera();

  const ensure = () => {
    renderer.getDrawingBufferSize(size);
    size.multiplyScalar(SCALE).floor(); // the crossing lasts ~0.4 s: render both media at 75 % size
    if (!rtAir || rtAir.width !== size.x || rtAir.height !== size.y) {
      rtAir?.dispose();
      rtWater?.dispose();
      rtAir = new THREE.WebGLRenderTarget(size.x, size.y, params);
      rtWater = new THREE.WebGLRenderTarget(size.x, size.y, params);
    }
  };

  return {
    /** renderMedium(under) must set the scene to that medium; the composite goes to the screen. */
    render(scene, camera, renderMedium, time) {
      ensure();
      renderMedium(false);
      renderer.setRenderTarget(rtAir);
      // (rtAir/rtWater are sampled with linear filtering when upscaled by the composite)
      renderer.render(scene, camera);
      renderMedium(true);
      renderer.setRenderTarget(rtWater);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      material.uniforms.tAir.value = rtAir.texture;
      material.uniforms.tWater.value = rtWater.texture;
      material.uniforms.uInvProj.value.copy(camera.projectionMatrixInverse);
      material.uniforms.uCamWorld.value.copy(camera.matrixWorld);
      material.uniforms.uTime.value = time;
      renderer.render(quadScene, quadCam);
    },
    /** Objects whose programs must be compiled before the first crossing. */
    compileTargets: { quadScene, quadCam },
    halfFloatTarget: () => new THREE.WebGLRenderTarget(4, 4, params),
    dispose() {
      rtAir?.dispose();
      rtWater?.dispose();
      rtAir = rtWater = null;
      quad.geometry.dispose();
      material.dispose();
    },
  };
}
