// The two actors share a ground anchor. Body profiles are shaded once, then
// the eyes, mouth, feet and articulated limbs are drawn for the current pose.
const pondCast=(()=>{
  const bodies=new Map(), stills=new Map();
  const unit=x=>Math.min(1,Math.max(0,x));
  const scale=4;
  function buffer(w,h){
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    return c;
  }
  function paint(g,color){g.fillStyle=color;g.fill()}
  function loop(g,x,y,a,b,color,angle=0){
    g.beginPath();g.ellipse(x,y,a,b,angle,0,TAU);paint(g,color);
  }
  function tint(fill,colors){
    colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));return fill;
  }
  const ramp=(g,x,y,u,v,...colors)=>tint(g.createLinearGradient(x,y,u,v),colors);
  const glow=(g,x,y,r,...colors)=>tint(g.createRadialGradient(x,y,0,x,y,r),colors);
  // Radius and height along a meridian, joined by cubic curves.
  const profiles={
    frog:[[0,0,8.2,0,10.3,4.8,11.7,11.9],
      [11.7,11.9,13.1,19,18.1,21.8,22.7,31.6],
      [22.7,31.6,27.5,41.8,28,51.7,22.3,60.1],
      [22.3,60.1,17.7,66.9,10.6,71.9,0,71.9]],
    egg:[[0,0,22.5,0,44,33,44,60.6],
      [44,60.6,44,81.4,30.3,97.8,12,99.4],
      [12,99.4,6,99.96,3.7,100,0,100]]
  };
  function sample(p,i,t){
    const f=1-t;
    return f*f*f*p[i]+3*f*t*(f*p[i+2]+t*p[i+4])+t*t*t*p[i+6];
  }
  function body(id){
    if(bodies.has(id))return bodies.get(id);
    const frog=id==='frog',shape=profiles[id],W=(frog?56:90)*scale,H=(frog?72:100)*scale;
    const c=buffer(W,H),g=c.getContext('2d',{willReadFrequently:true}),pixels=g.createImageData(W,H),data=pixels.data;
    let noise=6137;
    for(let j=0;j<H;j++){
      const y=(j+.5)/scale,seg=shape.find(s=>s[7]>=y);
      if(!seg)continue;
      let lo=0,hi=1;
      for(let n=0;n<16;n++){
        const mid=(lo+hi)*.5;
        if(sample(seg,1,mid)<y)lo=mid;else hi=mid;
      }
      const t=(lo+hi)*.5,r=sample(seg,0,t);
      const dr=sample(seg,0,t+.001)-sample(seg,0,t-.001);
      const dy=sample(seg,1,t+.001)-sample(seg,1,t-.001);
      const inv=1/Math.hypot(dr,dy),ny=dr*inv,nxz=dy*inv;
      const bellyY=frog?(y-44.5)/14.5:2;
      const underChin=frog?Math.exp(-((y-17)*(y-17))/12):0;
      for(let i=0;i<W;i++){
        const x=(i+.5-W*.5)/scale,u=x/r;
        if(Math.abs(u)>1)continue;
        const z=Math.sqrt(1-u*u),nx=u*nxz,nz=z*nxz;
        const key=-nx*.42+ny*.62+nz*.65;
        const soft=unit(.36+.66*key);
        const fill=unit(.16+.45*nz+.28*nx+.32*ny);
        const rim=unit((.3-nz)*3)*unit(.46+.63*ny-.23*nx);
        const sheen=unit(-.225*nx+.48*ny+.848*nz);
        const cube=sheen*sheen*sheen, spec=(cube*cube*cube)**2;
        const depth=1-y/(frog?72:100);
        const edge=(1-z)*(1-z);
        const belly=unit(8.2*(1-(x*x/392+bellyY*bellyY))+.47);
        const shade=unit(.06+.57*soft+.17*fill+.25*depth-.115*edge-.07*underChin*z+.13*rim);
        noise=(Math.imul(noise,1664525)+1013904223)>>>0;
        const grain=(noise>>>24)*.021-2.62;
        const ambient=grain+spec*9+rim*19;
        const k=(j*W+i)*4;
        data[k]=144+123*shade+ambient+belly*(4-17*shade);
        data[k+1]=94+141*shade+ambient+belly*(29-17*shade);
        data[k+2]=32+79*shade+ambient+belly*(68+26*shade)+(frog?4:9);
        data[k+3]=255*unit((r-Math.abs(x))*scale*nxz+.46);
      }
    }
    g.putImageData(pixels,0,0);bodies.set(id,c);return c;
  }
  function eye(g,x,y,r,look,blink){
    g.save();g.translate(x,y);
    loop(g,0,-.12*r,1.38*r,1.23*r,glow(g,0,-r*.23,r*1.32,'#79431aa1','#87461950','#8a4e1100'));
    if(blink>.85){
      g.beginPath();g.moveTo(-r,r*.23);g.quadraticCurveTo(0,-r*.56,r,r*.23);
      g.lineWidth=r*.33;g.strokeStyle='#474526';g.stroke();
    }else{
      g.scale(1,1-blink*.88);
      loop(g,0,0,r*1.05,r*1.09,glow(g,-.18*r,-.45*r,1.55*r,'#adc87d','#668337','#344921'));
      loop(g,look*r*.22,.01*r,r*.578,r*.69,glow(g,0,-.42*r,r,'#242d17','#0a100c','#11130a'));
      loop(g,(-.17+look*.22)*r,-.36*r,.148*r,.145*r,'#fffde3bc');
      loop(g,(.24+look*.22)*r,.23*r,.074*r,.067*r,'#dde7b26b');
    }
    g.restore();
  }
  function face(g,egg,p){
    const r=egg?4.95:2.53,space=egg?14.6:5.67,ey=egg?19.8:10.9;
    const look=p.look||0,open=unit(p.open||0),smile=p.smile||0;
    const blink=p.closed?1:p.still||calm?0:unit((Math.sin(now*1.87+(egg?0.72:0))-.984)*75);
    g.save();g.translate(look*(egg?2.3:1.15),0);
    for(const side of [-1,1])eye(g,space*side,ey,r,look,blink);
    g.translate(0,egg?27.4:14.75);
    const w=(egg?8.45:3.85)*(1+.4*open),lip=egg?1.2:.58;
    const top=lip*(.66+smile)-open*w*.46,bottom=lip*(2.1+smile)+open*w*1.24;
    g.beginPath();g.moveTo(-w,0);
    g.bezierCurveTo(-w*.8,top,w*.73,top,w,0);
    g.bezierCurveTo(w*.64,bottom,-w*.71,bottom,-w,0);
    g.closePath();
    paint(g,open>.12?ramp(g,0,-lip,0,bottom,'#472124','#281519','#773c29'):
      ramp(g,0,-.5,0,lip*1.85,'#542c12','#815025','#f4c778'));
    if(open>.3){
      g.clip();
      loop(g,-w*.06,bottom*.81,w*.66,open*w*.38,'#df7d62');
      loop(g,0,-lip-open*w*.33,w*.83,open*w*.29,'#fff4cf');
    }
    g.restore();
  }
  function foot(g){
    const sole=ramp(g,0,-3,1,2,'#807443','#555035','#392f20');
    loop(g,1.49,-.38,5.83,1.94,sole,.06);
    for(let i=0;i<3;i++)loop(g,4.7+i*.8,.62-i*.76,4.8-i*.26,.72,sole,.13-i*.07);
  }
  function leg(g,side,hop,step){
    g.save();g.scale(side,1);
    const sweep=step*side;
    const x=17.7+hop*3.2+sweep*4.8,y=98.2-hop*(9.3+2.5*side)-Math.abs(sweep)*1.4;
    const knee=15+hop*9+sweep*4;
    g.beginPath();g.moveTo(5,62);
    g.bezierCurveTo(8.6,74,knee-2.4,y-15,x-2.5,y-.8);
    g.quadraticCurveTo(x,y+1.5,x+3,y-.4);
    g.bezierCurveTo(knee+5.8,y-17,20.4,71,19.9,56);
    g.closePath();
    paint(g,ramp(g,8.8,80,20.2,78,'#bc8935','#e5b64a','#e9bf57','#c59034'));
    g.save();g.clip();
    g.fillStyle=ramp(g,14,63,14,79,'#784215c2','#a16b2500');g.fillRect(0,54,36,26);
    g.fillStyle=ramp(g,18,y-7,18,y-.5,'#89712300','#695a36');g.fillRect(0,y-7,33,8);
    g.restore();g.translate(x,y);g.rotate(hop*(.22+side*.32)+sweep*.16);foot(g);g.restore();
  }
  const arms=new Map();
  // Sweep tapered spheres along a rounded elbow. A small depth buffer
  // keeps the forearm equally thick at rest and at the tightest bend.
  function armSurface(bend){
    const key=Math.round(bend*15);
    if(arms.has(key))return arms.get(key);
    const a=key/30,mid=16.25*Math.cos(a),bow=11.35*Math.sin(a);
    const W=36*scale,H=44*scale, c=buffer(W,H),g=c.getContext('2d',{willReadFrequently:true});
    const img=g.createImageData(W,H),px=img.data,depth=new Float32Array(W*H);
    const upper=[0,0,bow*.36,mid*.32,bow,mid*.59,bow,mid];
    const lower=[bow,mid,bow,mid*1.38,bow*.49,mid*1.68,0,mid*2];
    for(let n=0;n<=48;n++){
      const p=n<24?upper:lower,t=n<24?n/24:(n-24)/24;
      const cx=(16+sample(p,0,t))*scale,cy=(7+sample(p,1,t))*scale;
      const r=(5.12-n*.019-.00058*n*n)*scale,rr=r*r;
      for(let j=Math.floor(cy-r);j<=cy+r;j++){
        const y=j+.5-cy;
        for(let i=Math.floor(cx-r);i<=cx+r;i++){
          const x=i+.5-cx,z=1-(x*x+y*y)/rr;
          if(z>depth[j*W+i])depth[j*W+i]=z;
        }
      }
    }
    for(let n=0;n<depth.length;n++){
      if(depth[n]<=0)continue;
      const y=((n/W|0)+.5)/scale-7;
      const level=unit(y/(2*mid)),shine=Math.sqrt(depth[n]);
      const tip=unit((y-2*mid+5.2)/5.7),blend=unit((y+4)/6.6);
      const light=shine*.82+.18*(1-level)+.16*(1-blend);
      const i=n*4;
      px[i]=(188+69*light)*(1-tip)+tip*(81+25*shine);
      px[i+1]=(132+87*light)*(1-tip)+tip*(65+24*shine);
      px[i+2]=(37+48*light)*(1-tip)+tip*(32+14*shine);
      px[i+3]=255*unit(depth[n]*9)*(.89+.11*blend);
    }
    g.putImageData(img,0,0);
    const piece={canvas:c,span:mid*2};
    arms.set(key,piece);return piece;
  }
  function arm(g,side,lift,fold,reach,wave){
    g.save();g.scale(side,1);g.translate(16.1,27.3);
    const bend=.61+fold*1.52-lift*.72+reach*.1-wave*1.4;
    const piece=armSurface(bend);
    g.rotate(-.256-lift*1.69+fold*.69+reach*.23-wave*.41);
    g.drawImage(piece.canvas,-16,-7,36,44);
    g.translate(0,piece.span);g.rotate(bend*.37);
    const fingers=ramp(g,-3.4,0,3.4,0,'#574429','#836933','#66522d','#453621');
    loop(g,0,.11,3.01,2.56,fingers);
    for(let i=-1;i<=1;i++)loop(g,i*1.72,1.5-.62*Math.abs(i),1.1,2.7-.38*Math.abs(i),fingers,-.09*i);
    loop(g,-2.53,-.28,1.05,2.03,fingers,.26);g.restore();
  }
  function figure(g,id,p){
    const egg=id==='egg',motion=p.still||calm?0:Math.sin(now*3.3+(egg?1.9:0));
    const lift=p.lift||0,fold=p.fold||0,step=p.step||0;
    const bob=(p.bend||0)*5+motion*.52;
    if(!egg){
      leg(g,-1,lift,step);leg(g,1,lift,step);
    }
    g.save();g.translate(0,bob);g.scale(1+bob*.002,1-bob*.008);
    const b=body(id);
    g.drawImage(b,-b.width/(2*scale),0,b.width/scale,b.height/scale);
    if(!egg){
      for(const side of [-1,1]){
        const wave=(side>0?p.wave||0:0);
        const up=unit(lift+(p.cheer||0)+wave*.94);
        const bend=unit(fold+wave*.13);
        if(!up)loop(g,side*20.7,46,12,16,glow(g,side*20.7,46,11.5,'#8144194e','#99532300'));
        arm(g,side,up,bend,side*step+motion*.15,wave);
      }
    }
    face(g,egg,p);g.restore();
  }
  function miniature(id,p){
    const key=p.still+'-'+id;
    if(!stills.has(key)){
      const c=buffer(384,252),g=c.getContext('2d');
      g.translate(192,6);g.scale(2.4,2.4);
      figure(g,id,p);stills.set(key,c);
    }
    return stills.get(key);
  }
  // Pre-rendered 3D poses use a square tile with a constant foot anchor.
  // The model renderer saves 6 columns of 384 px and 8 rows in one WebP.
  function posed(g,p,atlas){
    const step=(x,n)=>Math.round(unit(x||0)*n);
    const fixed={挥手:42,抱蛋:43,摘星:44,玩水:45,戴花:46,晚安:47,cover:44};
    const look=calm?0:p.look||0;
    let i=4+Math.round(Math.min(1,Math.max(-1,look))*4);
    if(p.still in fixed)i=fixed[p.still];
    else if(p.fold>.03&&p.open>.3)i=31+step((p.open-.42)/.58,5);
    else if(p.fold>.08)i=24+Math.max(1,step(p.fold,6));
    else if(p.lift>.06||p.cheer>.05)i=9+Math.max(1,step(Math.max(p.lift||0,p.cheer||0),8));
    else if(Math.abs(p.step||0)>.09){
      i=36+Math.max(1,step(Math.abs(p.step),5));
      if(p.step<0)g.scale(-1,1);
    }else if(p.wave>.10)i=17+Math.max(1,step(p.wave,7));
    else if(p.closed||(!calm&&Math.sin(now*1.87)>.99))i=9;
    const size=100/.925;
    g.drawImage(atlas,i%6*384,Math.floor(i/6)*384,384,384,-size/2,(100-size)/2,size,size);
  }
  return function actor(id,x,ground,height,p={}){
    ctx.save();
    ctx.translate(x,ground);
    const size=height/100;
    if(p.tilt)ctx.rotate(p.tilt);
    ctx.scale(size,size);ctx.translate(0,-100);
    const art=sprites[id];
    if(id==='frog'&&sprites.poses){
      posed(ctx,p,sprites.poses);
    }else if(art){
      const h=100*art.naturalHeight/Math.max(art.naturalHeight,art.naturalWidth);
      const w=h*art.naturalWidth/art.naturalHeight;
      ctx.drawImage(art,-w/2,100-h,w,h);
    }else if(p.still){
      ctx.drawImage(miniature(id,p),-80,-2.5,160,105);
    }else figure(ctx,id,p);
    ctx.restore();
  };
})();
