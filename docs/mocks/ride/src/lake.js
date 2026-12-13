import * as T from 'three';

export const sunDir = new T.Vector3(0.82, 0.69, -0.52).normalize();
export function lake(scene, skyTexture, random) {
  const clock = { value: 0 };
  const uniforms = { uSky: { value: skyTexture }, uSun: { value: sunDir }, uT: clock };
  const vertexShader = `
    varying vec3 v;
    void main(){
      v=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
    }
  `;
  const common = `
    varying vec3 v;
    uniform sampler2D uSky;
    uniform vec3 uSun;
    uniform float uT;
    vec3 sky(vec3 r) {
      vec2 uv=vec2(fract(.445+atan(r.x,-r.z)*.159155),.502+asin(clamp(r.y,0.,1.))*.31831);
      vec3 clouds=texture2D(uSky,uv).rgb;
      vec3 c=mix(vec3(.74,.845,.95),vec3(.052,.286,.664),smoothstep(-.025,.32,r.y));
      c=mix(c,clouds*vec3(1.,1.17,1.38),smoothstep(.0,.18,r.y)*.70);
      c+=pow(max(dot(r,uSun),0.),7.)*vec3(.28,.17,.09);
      return c;
    }
  `;
  const dome = new T.Mesh(
    new T.SphereGeometry(2200, 56, 24),
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      side: T.BackSide,
      depthWrite: false,
      fragmentShader:
        common +
        `
      void main(){
        gl_FragColor=vec4(sky(normalize(v-cameraPosition)),1.);
        #include <colorspace_fragment>
      }
    `,
    }),
  );
  dome.renderOrder = -10;
  scene.add(dome);
  const water = new T.Mesh(
    new T.PlaneGeometry(4300, 4300),
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader:
        common +
        `
    float hash(vec2 p){
      vec3 p3=fract(vec3(p.xyx)*.1031);
      p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float n(vec2 p){
      vec2 i=floor(p),u=fract(p);
      u=u*u*(3.-2.*u);
      return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),u.x),u.y);
    }
    void main(){
      vec3 ray=v-cameraPosition;
      float d=length(ray);
      ray/=d;
      vec2 p=v.xz;
      vec2 w=vec2(n(p*vec2(3.,.82)+uT*.54),n(p*.72-uT*.31));
      vec2 k=vec2(n(p*vec2(13.,3.2)-uT),n(p*vec2(6.,7.)+uT*.61));
      vec2 slope=(w-.5)*.44+(k-.5)*.5*(1.-smoothstep(10.,105.,d));
      vec3 normal=normalize(vec3(slope.x,1.,slope.y));
      vec3 r=reflect(ray,normal);
      vec3 base=mix(vec3(.032,.285,.28),vec3(.019,.135,.24),smoothstep(4.,34.,d));
      float fresnel=pow(1.-max(0.,-dot(normal,ray)),4.);
      vec3 colour=mix(base,vec3(.35,.65,.9),.37*fresnel*max(0.,r.y*2.+.25));
      colour+=vec3(1.,.93,.72)*pow(max(0.,dot(r,uSun)),220.)*4.5;
      colour=mix(colour,vec3(.44,.65,.79),smoothstep(65.,660.,d)*.81);
      gl_FragColor=vec4(colour,1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(120, 0, -500);
  scene.add(water);

  // A compressed horizon with the CN Tower, Rogers Centre and clustered high-rises.
  const city = new T.Group();
  const mist = new T.MeshBasicMaterial({ color: 0x9eb1bf, fog: false });
  const cube = new T.BoxGeometry();
  const boxes = new T.InstancedMesh(cube, mist, 230);
  const ob = new T.Object3D();
  for (let i = 0; i < 230; i++) {
    const x = random() * 430 - 215;
    const h = (2 + random() ** 2 * 18) * (1 + 1.7 * Math.exp(-((x - 48) ** 2) / 2400)) * 0.66;
    ob.scale.set(3 + random() * 5, h, 3 + random() * 7);
    ob.position.set(x, h / 2, -random() * 38);
    ob.updateMatrix();
    boxes.setMatrixAt(i, ob.matrix);
    boxes.setColorAt(i, new T.Color().setScalar(0.86 + random() * 0.38));
  }
  city.add(boxes);
  for (const [b, t, h, y] of [
    [3, 0.78, 50, 25],
    [3.7, 3.2, 4, 49],
    [1.1, 0.42, 19, 58],
    [1.95, 1.7, 2, 56],
    [4.2, 4.2, 1, 49],
  ]) {
    const m = new T.Mesh(new T.CylinderGeometry(t, b, h, 16), mist);
    m.position.set(-20, y, 4);
    city.add(m);
  }
  const stadium = new T.Mesh(
    new T.SphereGeometry(1, 16, 10),
    new T.MeshBasicMaterial({ color: 0xc9d4df, fog: false }),
  );
  stadium.scale.set(16, 6, 7);
  stadium.position.set(-41, 1, 10);
  city.add(stadium);
  city.scale.set(0.81, 0.8, 0.81);
  city.rotation.y = -0.79;
  scene.add(city);
  return (camera, time) => {
    clock.value = time;
    dome.position.copy(camera.position);
    city.position.set(camera.position.x + 915, -0.35, camera.position.z - 888);
  };
}
