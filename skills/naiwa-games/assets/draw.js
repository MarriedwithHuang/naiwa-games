// Original placeholders. Uploaded art, when present, retains its aspect ratio.
function pathPaint(fill,stroke,w=2){
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}
}
function oval(x,y,rx,ry,c,b,w=2){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);pathPaint(c,b,w)
}
function box(x,y,w,h,r,c,b,z=2){
  ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else{
    r=Math.min(w/2,h/2,r);ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
  }
  pathPaint(c,b,z)
}
function label(t,x,y,n,c=ink,a='center',bold=900){
  ctx.fillStyle=c;ctx.font=bold+' '+n+'px "Microsoft YaHei UI","PingFang SC",sans-serif';
  ctx.textAlign=a;ctx.textBaseline='middle';ctx.fillText(t,x,y+.5)
}
function headline(t,x,y,n){
  ctx.font='1000 '+n+'px "Microsoft YaHei UI","PingFang SC",sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.strokeStyle=ink;ctx.lineWidth=9;ctx.strokeText(t,x,y+5);
  ctx.fillStyle=ink;ctx.fillText(t,x,y+5);ctx.strokeText(t,x,y);
  ctx.fillStyle='#fff6be';ctx.fillText(t,x,y)
}
function line(pts,c=ink,z=2){
  ctx.beginPath();ctx.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);
  pathPaint(null,c,z)
}
function star(x,y,r,c=lemon,w=1.8,n=5){
  ctx.beginPath();for(let i=0;i<2*n;i++){
    const a=(i/n-.5)*PI,rr=i%2?r*.56:r;ctx.lineTo(x+rr*Math.cos(a),y+rr*Math.sin(a))
  }ctx.closePath();pathPaint(c,w?ink:null,w)
}
function pad(x,y,r,lit=false){
  oval(x,y+6,r*1.13,r*.40,'#1486873d');
  oval(x,y+2,r*1.28,r*.46,null,'#edfff6ab',1.6);
  oval(x,y+4,r,r*.365,'#459d6b',ink,2);
  ctx.beginPath();ctx.ellipse(x,y,r,r*.365,0,.65,TAU+.28);ctx.lineTo(x+2,y);ctx.closePath();pathPaint(lit?'#d7ec77':'#87db89',ink,2.4);
  for(let i=0;i<5;i++){const a=1.5+i*.94;line([x,y,x+r*.81*Math.cos(a),y+r*.28*Math.sin(a)],'#499f6980',1.6)}
  oval(x-r*.59,y-r*.11,r*.15,r*.05,'#ffffadba')
}
function face(open,frog=false){
  const d=frog?23:15,y=frog?-25:-4;
  for(const side of [-1,1]){
    const x=d*side;
    if(frog){oval(x,y,16,17,'#7fe4aa',ink,3.2);oval(x,y,11,12,white)}
    if(open||Math.sin(now*1.7)>.997)line([x-5,y+2,x,y-2,x+5,y+2],ink,3.6);
    else{oval(x,y,4.3,6.8,ink);oval(x-1,y-2.7,1.5,1.7,white)}
    oval((frog?34:25)*side,frog?-3:7,6.8,3.9,'#ff9985')
  }
  if(open){
    oval(0,frog?-2:9,11,9,ink);oval(0,frog?2:13,7,4,'#ff967e')
  }else{ctx.beginPath();ctx.arc(0,frog?-11:3,7,.42,PI-.42);pathPaint(null,ink,3)}
}
function actor(id,x,y,r,turn=0,open=false,squash=1){
  ctx.save();ctx.translate(x,y);ctx.rotate(turn);ctx.scale(r/46/squash,r/46*squash);
  const img=sprites[id];
  if(img){
    const z=100/Math.max(img.width,img.height);
    ctx.drawImage(img,-img.width*z*.5,-img.height*z*.5,img.width*z,img.height*z)
  }else if(id==='egg'){
    ctx.beginPath();ctx.moveTo(0,-48);ctx.bezierCurveTo(30,-48,50,10,31,32);ctx.bezierCurveTo(18,49,-22,48,-34,28);ctx.bezierCurveTo(-48,7,-27,-48,0,-48);
    pathPaint('#fff9e6',ink,3.4);oval(-15,-27,6,8,'#fff');
    ctx.beginPath();ctx.moveTo(-37,16);ctx.quadraticCurveTo(-2,28,37,16);ctx.lineTo(34,28);ctx.quadraticCurveTo(0,40,-35,28);ctx.closePath();
    pathPaint('#ff6f53',ink,2.7);line([21,29,42,42,41,32,53,31,33,22],ink,3);
    ctx.closePath();pathPaint('#ff7558',ink,2.7);oval(29,24,8,7,'#ffac6a',ink,2.2);face(open)
  }else{
    oval(0,3,45,37,'#6fdfa4',ink,3.3);
    oval(0,23,28,15,'#fff4bd');
    ctx.beginPath();ctx.arc(0,-9,44,PI+.12,TAU-.12);pathPaint(null,ink,10);pathPaint(null,'#ffa949',5.5);
    for(const side of [-1,1]){
      oval(43*side,-5,8,14,'#ffc64a',ink,3);oval(25*side,30,14,8,'#49b993',ink,2.6)
    }
    face(open,true)
  }
  ctx.restore()
}
function hero(x,y,r,turn=0,open=false,squash=1){
  if(shield>0&&(shield>.84||Math.floor(shield/.21)%2===0)){
    oval(x,y,r*1.53,r*1.53,'#c8faff68','#faffff',3.5);
    oval(x,y,r*1.65,r*1.65,null,'#318ec6',1.5)
  }
  actor('egg',x,y,r,turn,open,squash);
}
function flower(x,y,r){
  for(let i=0;i<5;i++){const a=i*TAU/5;oval(x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.6,r*.46,r*.48,'#fff4f5','#e989a1',.95)}
  oval(x,y,r*.39,r*.39,lemon)
}
function backdrop(){
  const g=ctx.createLinearGradient(0,0,0,680);g.addColorStop(0,'#fff1b9');g.addColorStop(.32,'#b3f1dd');g.addColorStop(1,'#64cfd1');
  ctx.fillStyle=g;ctx.fillRect(0,0,400,680);
  const t=calm?0:now;
  for(let i=0;i<21;i++){
    const x=(109*i+27)%380+Math.sin(t*.66+i)*5,y=(61*i+48)%460+160;
    line([x-10,y,x+10+(i*21)%13,y],'#ffffff53',2);
    if(i%2===0)line([x-19,y+5,x+3,y+5],'#ffffff65',2)
  }
  for(const [x,y,r] of [[-8,143,55],[392,206,43],[14,408,42],[391,521,53],[13,641,65]]){
    ctx.save();ctx.translate(x,y+Math.sin(t+x)*2);ctx.rotate(x>200?-.45:.32);ctx.beginPath();
    ctx.moveTo(0,0);ctx.ellipse(0,0,r,r*.72,0,.5,TAU);ctx.closePath();
    pathPaint('#67c88a82','#409c8220',2);ctx.restore()
  }
  flower(22,137,12);flower(380,512,15);flower(22,627,15);
  for(let i=0;i<5;i++){
    const x=i*99+12,y=66+11*Math.cos(i);
    oval(x,y,32,8,'#fffef568');oval(x+12,y-5,12,10,'#fffef568')
  }
}
function titleArt(intro,happy){
  const t=calm?0:now,beat=Math.sin(t*3);
  const elapsed=now-reactionAt;
  const frogLaugh=reaction==='laugh'&&elapsed>=0&&elapsed<reactionSpan;
  const eggLaugh=frogLaugh&&elapsed>.33&&elapsed<1.06;
  const eggHop=eggLaugh&&!calm?Math.sin((elapsed-.33)/.73*PI):0;
  const frogHop=frogLaugh&&!calm?Math.abs(Math.sin(elapsed*(elapsed<1.6?15:19))):0;
  oval(200,399,150,20,null,'#fffde785',2);
  pad(218,377,102);pad(119,393,65,true);
  actor('frog',244,311+4*beat-11*frogHop,81,.08*Math.sin(t*2)+.17*frogHop,intro||frogLaugh,1-.08*frogHop);
  actor('egg',131,326+6*beat-8*eggHop,67,-.12+.04*beat-.09*eggHop,eggLaugh,1-.08*eggHop);
  flower(289,384,18);flower(82,397,11);
  star(70,279,14,lemon,2);star(313,238,12,white,1.7,4);star(96,231,8,lemon,1.5,4);
  if(intro||frogLaugh){
    line([306,286,327,274],ink,4);line([312,301,332,300],ink,4);
    line([183,250,170,235],ink,4);line([191,239,189,225],ink,4)
  }
  if(eggLaugh){line([77,319,57,310],ink,4);line([75,329,56,330],ink,4)}
  if(!intro&&recordCue>0)label('···',200,246,27,ink);
}
