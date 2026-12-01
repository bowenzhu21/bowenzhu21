// A ground-plane projection keeps the lane markings and asphalt moving at their actual depths.
function makeRoadRenderer(asphalt) {
  const surface = document.createElement("canvas");
  surface.width = 1280;
  surface.height = 288;
  const gl = surface.getContext("webgl2", {alpha: true, premultipliedAlpha: false, antialias: false});
  if (!gl) throw new Error("WebGL 2 is required for the animated roadway.");
  function shader(type, source) {
    const result = gl.createShader(type);
    gl.shaderSource(result, source);
    gl.compileShader(result);
    if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(result));
    return result;
  }
  const vertex = shader(gl.VERTEX_SHADER, `#version 300 es
    void main() {
      vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
    }`);
  const fragment = shader(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float;
    out vec4 color;
    uniform sampler2D pavement;
    uniform vec2 vanishing, anchor;
    uniform float depth, travel, focal;
    float stripe(float delta, float halfWidth) {
      float edge = clamp(fwidth(delta)*.65,.002,halfWidth*.9);
      return 1.0-smoothstep(halfWidth-edge,halfWidth+edge,abs(delta));
    }
    float period(float value,float spacing) {
      return mod(value + spacing*.5, spacing)-spacing*.5;
    }
    void main() {
      vec2 p=vec2(gl_FragCoord.x,288.0-gl_FragCoord.y);
      if(p.y<=vanishing.y) { color=vec4(0); return; }
      float z=depth*(anchor.y-vanishing.y)/(p.y-vanishing.y);
      float l=((p.x-vanishing.x)*z-depth*(anchor.x-vanishing.x))/focal;
      float s=z-depth+travel+.85*l;
      if(l < -12.0 || l > 9.1 || z > 2900.) {color=vec4(0);return;}
      vec2 uv=vec2(s/8.,l/5.);
      vec3 stone=texture(pavement,uv).rgb;
      float grain=dot(stone,vec3(.31,.49,.20))-.35;
      float aggregate=texture(pavement,vec2(s/24.,l/12.)).g-.35;
      vec3 base=vec3(.378,.367,.355)+grain*.57+aggregate*.12;
      float track=abs(period(l+1.76,3.6));
      base-=.019*(1.-smoothstep(.2,.72,abs(track-.79)));
      float paintTexture=clamp(.92+grain*.65,.62,1.);
      float dashed=1.-smoothstep(1.63,1.83,abs(period(s,12.)));
      float lane=stripe(period(l-1.8,3.6),.072)*dashed;
      float center=l+1.80;
      float yellow=max(stripe(center-.108,.058),stripe(center+.108,.058));
      if(abs(center)<.45) lane=0.;
      float edge=max(stripe(l+10.72,.079),stripe(l-8.73,.079));
      base=mix(base,vec3(.82,.815,.762),max(lane,edge)*paintTexture*.91);
      base=mix(base,vec3(.89,.67,.29),yellow*paintTexture*.93);
      float stud=stripe(center,.045)*stripe(period(s-1.,12.),.074);
      base=mix(base,vec3(.99,.83,.45),stud*.9);
      float joint=period(s-l*.04-5.,48.);
      base=mix(base,vec3(.22,.23,.23),stripe(joint,.028)*.85);
      // Diagonal hanger shadows continue from the deck onto the passing car.
      float hanger=period(s-12.-(l+11.82)*.64,24.);
      float sh=1.-smoothstep(.09,.27,abs(hanger));
      base*=mix(vec3(1.),vec3(.71,.75,.81),sh);
      if(l< -10.98) {
        base=mix(vec3(.58,.53,.47),base,.25)+aggregate*.14;
        base-=stripe(period(s,4.),.021)*.13;
      }
      float haze=smoothstep(48.,410.,z)*.28;
      color=vec4(mix(base,vec3(.66,.67,.65),haze),1.);
    }`);
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.viewport(0, 0, surface.width, surface.height);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, asphalt);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  const loc = Object.fromEntries(["vanishing","anchor","depth","travel","focal"].map(k=>[k,gl.getUniformLocation(program,k)]));
  return function draw(ctx, camera, travel) {
    gl.uniform2f(loc.vanishing, camera.vx, camera.vy);
    gl.uniform2f(loc.anchor, camera.x, camera.y);
    gl.uniform1f(loc.depth, camera.depth);
    gl.uniform1f(loc.focal, camera.focal);
    gl.uniform1f(loc.travel, travel);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    ctx.drawImage(surface, 0, 0);
  };
}
