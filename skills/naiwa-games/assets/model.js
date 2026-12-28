// Local GLB material study. The preset is keyed to this 3D mesh and its UV layout.
const goldModel=(()=>{
  const sourceHash='5677d298601df1b5e6643940a1d528370c6109c823f5c45d13c62051eae349fb';
  const decoder=new TextDecoder(),encoder=new TextEncoder();
  const align=n=>(n+3)&~3;
  const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
  const fail='请选择「普通奶粉」的原始粉色 pink.glb。此调色方案不能套在其他模型上。';
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const png=c=>new Promise((resolve,reject)=>c.toBlob(v=>v?resolve(v):reject(Error('贴图编码失败。')),'image/png'));
  // No external buffers, shaders, network resources or glTF extensions are loaded.
  async function read(bytes){
    if(!crypto.subtle)throw Error('请在本地文件或 HTTPS 页面中打开模型工具。');
    if(bytes.byteLength!==5717996||await sha(bytes)!==sourceHash)throw Error(fail);
    const header=new DataView(bytes),length=header.getUint32(12,true);
    const doc=JSON.parse(decoder.decode(new Uint8Array(bytes,20,length)));
    const bin=new Uint8Array(bytes,28+length,doc.buffers[0].byteLength);
    const image=doc.images[0],slot=doc.bufferViews[image.bufferView];
    const img=await createImageBitmap(new Blob([bin.slice(slot.byteOffset,slot.byteOffset+slot.byteLength)],{type:image.mimeType}));
    const rose=canvas(img.width,img.height);
    rose.getContext('2d',{willReadFrequently:true}).drawImage(img,0,0);img.close();
    const gold=canvas(rose.width,rose.height);
    const pixels=rose.getContext('2d').getImageData(0,0,rose.width,rose.height);
    const edits=recolor(pixels.data);
    gold.getContext('2d').putImageData(pixels,0,0);
    function data(idx){
      const acc=doc.accessors[idx],view=doc.bufferViews[acc.bufferView];
      const kind={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[acc.componentType];
      const offset=bin.byteOffset+(view.byteOffset||0)+(acc.byteOffset||0);
      return new kind(bytes,offset,acc.count*({VEC3:3,VEC2:2,SCALAR:1})[acc.type]);
    }
    const parts=doc.meshes.flatMap(mesh=>mesh.primitives.map(p=>({
      xyz:data(p.attributes.POSITION),normal:data(p.attributes.NORMAL),
      uv:p.attributes.TEXCOORD_0===undefined?null:data(p.attributes.TEXCOORD_0),
      triangles:data(p.indices),material:p.material,
      color:doc.materials[p.material].pbrMetallicRoughness.baseColorFactor||[1,1,1,1]
    })));
    async function save(){
      const updated=JSON.parse(JSON.stringify(doc));
      const newMap=new Uint8Array(await (await png(gold)).arrayBuffer());
      const start=slot.byteOffset,end=align(start+slot.byteLength);
      const diff=align(newMap.byteLength)-(end-start);
      for(const v of updated.bufferViews)if(v.byteOffset>=end)v.byteOffset+=diff;
      updated.bufferViews[image.bufferView].byteLength=newMap.length;
      updated.buffers[0].byteLength=bin.byteLength+diff;
      updated.materials[3].name='Warm gold skin · cream belly and graphite tips';
      updated.images[0].name='naifen-warm-gold';
      updated.nodes[4].extras.finish='Manual yellow palette on the pink model';
      updated.nodes[4].extras.original_sha256=sourceHash;
      const json=encoder.encode(JSON.stringify(updated)),j=align(json.length),n=align(bin.length+diff);
      const out=new Uint8Array(28+j+n),view=new DataView(out.buffer);
      [0x46546c67,2,out.length,j,0x4e4f534a].forEach((v,i)=>view.setUint32(i*4,v,true));
      out.fill(32,20,20+j);out.set(json,20);
      view.setUint32(20+j,n,true);view.setUint32(24+j,0x004e4942,true);
      out.set(bin.subarray(0,start),28+j);
      out.set(newMap,28+j+start);
      out.set(bin.subarray(end),28+j+end+diff);
      return out;
    }
    return {parts,rose,gold,save,edits};
  }
  // Manual palette: #E997A6 -> #FFD553. The source UV ramp has two branches,
  // from #554E46 at the tips and #DFD2C3 at the belly. Project each texel
  // onto its own branch, then replace only its rose contribution.
  function recolor(rgba){
    let count=0;
    for(let i=0;i<rgba.length;i+=4){
      const r=rgba[i],g=rgba[i+1],b=rgba[i+2];
      const t=g>151?((r-223)*10-(g-210)*59-(b-195)*29)/4422:
        ((r-85)*148+(g-78)*73+(b-70)*96)/36449;
      const mix=Math.min(1,Math.max(0,t));
      if(!mix)continue;
      rgba[i]=r+22*mix;
      rgba[i+1]=g+62*mix;
      rgba[i+2]=b-83*mix;
      count++;
    }
    return count;
  }
  // The source is a static surface. The preview bends the mesh in model space;
  // the GLB export keeps the undeformed mesh, normals, UVs and original scale.
  // The shoulders are fused to the torso in the unrigged source. For reaching
  // poses only, close the two flanks using measured horizontal sections of
  // that mesh and fit a pair of bent sleeves to the original hand geometry.
  function animationRig(body){
    const profile=[ // local height .60 to 1.60, step .05: radii X/Z and Z origin
      [.30,.244,-.023],[.342,.294,-.020],[.375,.327,-.015],[.400,.352,-.008],
      [.418,.368,-.003],[.431,.380,0],[.44,.389,.002],[.445,.393,.004],
      [.445,.396,.005],[.442,.395,.005],[.436,.390,.004],[.427,.382,.002],
      [.415,.369,-.001],[.404,.354,-.002],[.39,.337,-.003],[.37,.321,-.002],
      [.348,.304,.001],[.32,.286,.007],[.29,.267,.015],[.266,.246,.026],[.25,.225,.037]
    ];
    const unit=x=>Math.max(0,Math.min(1,x));
    const smooth=x=>{x=unit(x);return x*x*(3-2*x)};
    const add=(a,b,t=1)=>[a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t];
    const sub=(a,b)=>add(a,b,-1);
    const lerp=(a,b,t)=>add(a,sub(b,a),t);
    const unit3=v=>{const m=Math.hypot(...v)||1;return v.map(x=>x/m)};
    const cross=([a,b,c],[u,v,w])=>[b*w-c*v,c*u-a*w,a*v-b*u];
    const bez=(a,b,c,d,t)=>lerp(lerp(lerp(a,b,t),lerp(b,c,t),t),lerp(lerp(b,c,t),lerp(c,d,t),t),t);
    const dir=(a,b)=>[Math.sin(a)*Math.cos(b),-Math.cos(a)*Math.cos(b),Math.sin(b)];
    const section=y=>{
      const t=unit(y-.60)*20,i=Math.min(19,Math.floor(t));
      return lerp(profile[i],profile[i+1],t-i);
    };
    const core={...body,material:4,xyz:body.xyz.slice(),normal:body.normal.slice()};
    const {xyz,normal,uv,triangles}=body;
    for(let i=0;i<xyz.length;i+=3){
      const x=xyz[i],y=xyz[i+1],z=xyz[i+2];
      if(y<=.60||y>=1.60||Math.abs(x)<.211)continue;
      const [a,b,o]=section(y);
      const length=Math.hypot(x/a,(z-o)/b);
      const w=smooth((Math.abs(x)/a-.67)/.22)*smooth((y-.60)/.033)*smooth((1.60-y)/.072);
      if(!w)continue;
      const factor=1+(1/length-1)*w;
      const u=x*factor,v=(z-o)*factor;
      core.xyz[i]=u;core.xyz[i+2]=v+o;
      const [da,db,dz]=sub(section(y+.037),section(y-.037)).map(x=>x/.074);
      const dy=-da*u*u/(a*a*a)-db*v*v/(b*b*b)-dz*v/(b*b);
      const n=unit3([u/(a*a),dy,v/(b*b)]);
      normalMix(i,n,w);
    }
    function normalMix(i,n,w){
      for(let j=0;j<3;j++)core.normal[i+j]=normal[i+j]*(1-w)+w*n[j];
    }
    const sides=[-1,1];
    const hands=sides.map(sign=>{
      const ids=[],idx=new Map(),tris=[];
      // Hand vertices sit on separate UV islands. Keep the original fingers.
      for(let k=0;k<triangles.length;k+=3){
        const a=triangles[k],b=triangles[k+1],c=triangles[k+2];
        if(![a,b,c].every(id=>{
          const j=id*3;
          return uv[id*2]>.74&&xyz[j]*sign>.4&&xyz[j+1]<.803&&xyz[j+1]>.61;
        }))continue;
        for(const id of [a,b,c]){
          if(!idx.has(id)){idx.set(id,ids.length);ids.push(id)}
          tris.push(idx.get(id));
        }
      }
      return {ids,tris};
    });
    const count=54,circle=24,span=(count+1)*circle;
    const total=span*2+hands[0].ids.length+hands[1].ids.length;
    const out=[],joints={material:5,color:[1,1,1,1],xyz:new Float32Array(total*3),
      normal:new Float32Array(total*3),uv:new Float32Array(total*2)};
    joints.uv.fill(.044);
    let offset=0;
    for(const hand of hands){
      hand.base=offset;
      for(let i=0;i<count;i++)for(let k=0;k<circle;k++){
        const j=offset+i*circle,a=j+k,b=j+(k+1)%circle;
        out.push(a,b,b+circle,b+circle,a+circle,a);
      }
      const base=offset+span;
      for(const i of hand.tris)out.push(i+base);
      hand.ids.forEach((id,j)=>joints.uv.set(uv.subarray(id*2,id*2+2),(base+j)*2));
      offset=base+hand.ids.length;
    }
    joints.triangles=new Uint16Array(out);
    function move(p){
      sides.forEach((sign,index)=>{
        const hand=hands[index],jump=p.lift||0,hug=p.fold||0,wave=sign>0?p.wave||0:0;
        const a=dir(.562+jump*.815+wave*.58+.025*hug,.1+jump*.22+wave*.11+hug*.615);
        const b=dir(-.054+jump*1.84+wave*3.39-hug*1.31,.272+jump*.048+wave*.052+hug*.085);
        const start=[.298,1.413,.025],elbow=add(start,a,.379-.034*jump),wrist=add(elbow,b,.312-.041*jump);
        const mid=add(elbow,sub(b,a),.039);
        function point(t){
          if(t<.5)return bez(start,add(start,a,.149),add(elbow,a,-.139),mid,2*t);
          return bez(mid,add(elbow,b,.119),add(wrist,b,-.121),wrist,2*t-1);
        }
        function place(i,pos,n){
          joints.xyz.set([pos[0]*sign,pos[1],pos[2]],i*3);
          joints.normal.set([n[0]*sign,n[1],n[2]],i*3);
        }
        const z=[0,0,1];
        for(let j=0;j<=count;j++){
          const t=unit((j-7)/(count-14));
          const angle=(j<7?(j-7)/7:j>count-7?(j-count+7)/7:0)*Math.PI/2;
          const path=point(t),tangent=unit3(sub(point(t+.001),point(t-.001)));
          const axis=unit3(cross(z,tangent)),depth=cross(tangent,axis);
          const radius=.109-.034*t+.004*Math.sin(Math.PI*t);
          for(let i=0;i<circle;i++){
            const rot=i*Math.PI*2/circle;
            const rim=axis.map((x,l)=>x*Math.cos(rot)+depth[l]*Math.sin(rot));
            const n=rim.map((x,l)=>x*Math.cos(angle)+tangent[l]*Math.sin(angle));
            place(hand.base+j*circle+i,add(path,n,radius),n);
          }
        }
        const right=unit3(cross(z,b)),forward=cross(b,right);
        const align=(x,y,z)=>right.map((v,j)=>v*x-b[j]*y+forward[j]*z);
        hand.ids.forEach((id,j)=>{
          const k=id*3;
          const local=align(xyz[k]*sign-.494,xyz[k+1]-.781,xyz[k+2]-.155);
          place(hand.base+span+j,add(wrist,local),align(normal[k]*sign,normal[k+1],normal[k+2]));
        });
      });
    }
    return {core,joints,move};
  }

  const vs=`#version 300 es
  precision highp float;
  layout(location=0) in vec3 pos;
  layout(location=1) in vec3 norm;
  layout(location=2) in vec2 uv;
  uniform vec4 camera, action, face, lean;
  uniform int part;
  out vec2 tex;
  out vec3 nrm, original, viewPos;
  mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
  vec3 pose(vec3 p){
    float side=sign(p.x),x=abs(p.x),y=p.y;
    float jump=action.x,stepSide=action.w*side;
    float leg=1.0-smoothstep(.416,.649,y);
    if (leg>0.0&&part!=5){
      vec3 q=p;
      float raise=max(stepSide,0.0);
      float kick=smoothstep(.202,.346,y);
      vec2 local=q.yz-vec2(.298,-.045);
      q.yz+=(turn(jump*1.02+raise*.58)*local-local)*(1.0-kick);
      local=q.yz-vec2(.567,-.062);
      q.yz=vec2(.567,-.062)+turn(-jump*.52-stepSide*.286)*local;
      q.xy=vec2(side*.202,.579)+turn(side*(jump*(.378+.075*side)+stepSide*.19))*(q.xy-vec2(side*.202,.579));
      q.y+=jump*(.038+.018*side)+raise*.024+max(-stepSide,0.)*.056;
      p=mix(p,q,leg);
    }
    // Eyelids close around the eye axis. The mouth stays anchored to the face.
    if(part==0||part==1){
      float lid=face.y;
      p.y=1.87+(p.y-1.87)*(1.0-.91*lid)+(.008-.018*lid)*lid*pow((x-.126)/.056,2.0);
      p.z+=.006*lid;
    }
    float head=smoothstep(1.35,1.73,y);
    vec2 pair=p.yz-vec2(1.59,.04);
    p.yz+=head*(turn(face.z)*pair-pair);
    p.y-=smoothstep(.04,1.75,y)*lean.x;
    p.x+=lean.y*smoothstep(.15,2.09,y);
    p.xy=turn(face.w)*(p.xy-vec2(0.0,1.0))+vec2(0.0,1.0);
    return p;
  }
  vec3 project(vec3 p){
    p.xz=turn(-camera.x)*p.xz;
    p.yz=turn(camera.y)*p.yz;
    return p;
  }
  void main(){
    vec3 p=pose(pos);
    vec3 n=norm;
    if(dot(action,action)+dot(lean,lean)+dot(face.zw,face.zw)>.00001){
      vec3 tangent=normalize(cross(n,abs(n.y)<.92?vec3(0,1,0):vec3(1,0,0)));
      vec3 layer=cross(n,tangent);
      n=normalize(cross(pose(pos+tangent*.001)-p,pose(pos+layer*.001)-p));
    }
    nrm=project(n);original=pos;tex=uv;
    viewPos=project(p-vec3(0,1.0,0));
    gl_Position=vec4(viewPos.x*camera.z*camera.w,viewPos.y*camera.z,-viewPos.z*.34,1.0);
  }`;
  const fs=`#version 300 es
  precision highp float;
  precision highp int;
  in vec2 tex;
  in vec3 nrm, original, viewPos;
  uniform sampler2D skin;
  uniform int part;
  uniform vec4 pigment, face;
  out vec4 result;
  float sq(float x){return x*x;}
  void main(){
    vec3 n=normalize(nrm);
    vec3 light=normalize(vec3(-.46,.69,.62));
    vec3 base=part>=3?texture(skin,tex).rgb:pow(pigment.rgb,vec3(.454545));
    float shadow=1.0;
    if(part==4&&(tex.x>.74||tex.y>.85)&&original.y>.59)base=textureLod(skin,vec2(.04,.04),0.).rgb;
    if(part==3||part==4){
      float x=abs(original.x),y=original.y;
      float crease=exp(-sq((x-.434)/.054)-sq((y-1.04)/.27)-sq((original.z-.135)/.12));
      float chin=exp(-sq((y-.53)/.11)-sq((x-.218)/.143)-sq(original.z/.19));
      float iris=exp(-sq((x-.126)/.085)-sq((y-1.872)/.081)-sq((original.z-.241)/.117));
      shadow=1.0-(part==3?.108:0.)*crease-.157*chin-.145*iris;
      if(face.x>.025&&y>1.56&&y<1.80&&original.z>.204){
        float o=face.x;
        vec2 q=vec2(original.x/(.091+.028*o),(y-1.758+.046*o)/(.009+.066*o));
        float inside=1.0-smoothstep(.91,1.04,length(q)-.14*q.y);
        vec3 lip=mix(vec3(.171,.058,.06),vec3(.47,.156,.121),.5-.5*q.y);
        lip=mix(lip,vec3(.939,.452,.399),1.0-smoothstep(.94,1.036,length((q-vec2(0,-.79))*vec2(1.47,2.55))));
        lip=mix(lip,vec3(.996,.955,.806),smoothstep(.55,.64,q.y-.21*q.x*q.x));
        base=mix(base,lip,inside);
      }
    }else if(part==2&&face.x>.028)discard;
    float key=max(0.0,.19+.81*dot(n,light));
    float fill=max(0.0,dot(n,normalize(vec3(.75,.17,.82))));
    float occl=clamp(.58+.44*n.y,0.0,1.0);
    vec3 diff=vec3(.66,.60,.58)+vec3(.275,.322,.36)*key+vec3(.159,.172,.149)*fill+.095*occl;
    vec3 col=base*mix(diff,vec3(1),.14)*shadow;
    float rim=pow(1.0-clamp(n.z,0.0,1.0),3.0)*max(0.0,n.y+.22);
    float sheen=pow(max(dot(n,normalize(light+vec3(0,0,1))),0.0),part<=1?27.0:22.0);
    col+=vec3(.99,.985,.881)*(rim*.09+sheen*(part<=1?.15:.057));
    if(part<2&&face.y<.6){
      float shine=length((original.xy-vec2(sign(original.x)*.131-.009,1.883))*vec2(90,94));
      col+=vec3(.66)*(1.0-smoothstep(.47,.83,shine));
    }
    result=vec4(clamp(col,0.0,1.0),1.0);
  }`;
  function display(c,model){
    const gl=c.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true,premultipliedAlpha:true});
    if(!gl)throw Error('请用支持 WebGL 2 的浏览器打开。');
    const shader=(type,code)=>{
      const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      return s;
    };
    const pr=gl.createProgram();
    for(const s of [shader(gl.VERTEX_SHADER,vs),shader(gl.FRAGMENT_SHADER,fs)]){
      gl.attachShader(pr,s);gl.deleteShader(s);
    }
    gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    const refs=['camera','action','face','lean','part','pigment'].map(k=>gl.getUniformLocation(pr,k));
    const textures=[model.gold,model.rose].map(img=>{
      const t=gl.createTexture(),k=gl.TEXTURE_2D;
      gl.bindTexture(k,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
      gl.texImage2D(k,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      gl.texParameteri(k,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(k,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.generateMipmap(k);return t;
    });
    const buffers=[];
    function upload(type,values){
      const b=gl.createBuffer();buffers.push(b);gl.bindBuffer(type,b);gl.bufferData(type,values,gl.STATIC_DRAW);
    }
    const rig=animationRig(model.parts.find(p=>p.material===3));
    const parts=[...model.parts,rig.core,rig.joints].map(p=>{
      const vao=gl.createVertexArray(),streams=[];gl.bindVertexArray(vao);
      [p.xyz,p.normal,p.uv].forEach((a,i)=>{
        if(!a)return;
        upload(gl.ARRAY_BUFFER,a);streams.push(buffers[buffers.length-1]);gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,i===2?2:3,gl.FLOAT,false,0,0);
      });
      upload(gl.ELEMENT_ARRAY_BUFFER,p.triangles);
      return {vao,streams,mat:p.material,color:p.color,length:p.triangles.length,
        type:p.triangles instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT};
    });
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    function render(p={}){
      gl.viewport(0,0,c.width,c.height);gl.useProgram(pr);
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.bindTexture(gl.TEXTURE_2D,textures[+!!p.pink]);
      gl.uniform4f(refs[0],p.yaw||0,p.pitch||0,p.zoom||.925,c.height/c.width);
      gl.uniform4f(refs[1],p.lift||0,p.wave||0,p.fold||0,p.step||0);
      gl.uniform4f(refs[2],p.open||0,p.blink||0,p.nod||0,p.roll||0);
      gl.uniform4f(refs[3],p.bend||0,p.sway||0,0,0);
      const posing=!!(p.lift||p.wave||p.fold);
      if(posing)rig.move(p);
      for(const part of parts){
        if(posing?part.mat===3:part.mat>=4)continue;
        if(part.mat===5)[rig.joints.xyz,rig.joints.normal].forEach((a,i)=>{
          gl.bindBuffer(gl.ARRAY_BUFFER,part.streams[i]);gl.bufferSubData(gl.ARRAY_BUFFER,0,a);
        });
        gl.bindVertexArray(part.vao);gl.uniform1i(refs[4],part.mat);
        gl.uniform4fv(refs[5],part.color);
        gl.drawElements(gl.TRIANGLES,part.length,part.type,0);
      }
    }
    function close(){
      parts.forEach(p=>gl.deleteVertexArray(p.vao));buffers.forEach(b=>gl.deleteBuffer(b));
      textures.forEach(t=>gl.deleteTexture(t));gl.deleteProgram(pr);
    }
    return {render,close};
  }
  const frameSize=384, columns=6, rows=8;
  const poses=[];
  // Each pose is rendered with the same foot line and orthographic scale.
  for(let i=-4;i<=4;i++)poses.push({yaw:i*.085});
  poses.push({blink:1});
  for(let i=1;i<=8;i++){const t=i/8;poses.push({lift:t,open:.84*t,nod:-.18*t})}
  for(let i=1;i<=7;i++){const t=i/7;poses.push({wave:t,sway:.043*t,open:.27*t,yaw:-.085*t})}
  for(let i=1;i<=6;i++){const t=i/6;poses.push({fold:t,nod:.22*t,bend:.032*t})}
  for(let i=0;i<6;i++){const t=i/5;poses.push({fold:.85+t*.15,nod:-.29+t*.16,bend:.078*t,open:.42+.58*t,blink:t>.32?1:0})}
  for(let i=1;i<=5;i++){const t=i/5;poses.push({step:t,yaw:.42*t,open:.42*t,sway:.105*t})}
  poses.push({wave:1,yaw:-.21,open:.32},{fold:1,nod:.12},{lift:.92,open:.82,nod:-.15},
    {lift:.58,open:.36,yaw:.19},{wave:.27,yaw:-.12},{blink:1,nod:.28,fold:.72,bend:.08});
  async function sheet(model,progress=()=>{}){
    const out=canvas(frameSize*columns,frameSize*rows);
    const ctx=out.getContext('2d',{alpha:true,willReadFrequently:true});
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    const c=canvas(frameSize*2,frameSize*2),v=display(c,model);
    try{
      for(let i=0;i<poses.length;i++){
        v.render(poses[i]);
        ctx.drawImage(c,(i%columns)*frameSize,Math.floor(i/columns)*frameSize,frameSize,frameSize);
        progress(i+1,poses.length);
        if(i%4===3)await new Promise(r=>setTimeout(r,0));
      }
    }finally{v.close()}
    return new Promise((resolve,reject)=>out.toBlob(b=>b&&b.type==='image/webp'?
      resolve(b):reject(Error('此浏览器不支持导出 WebP，请使用 Chrome 或 Edge。')),'image/webp',.955));
  }
  return {read,display,sheet,poses,sourceHash};
})();
