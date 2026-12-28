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
function groundShade(x,y,r){
  for(let i=3;i>=1;i--)oval(x,y+1,r*(.59+i*.16),r*(.08+i*.045),'#313c2530');
}
function thorn(r){
  star(0,0,r,'#25475c',2.5,10);oval(0,0,r*.61,r*.61,'#25475c');
  const d=r*.25;
  line([-d,-d,d,d],'#ff9f8a',r*.15);line([-d,d,d,-d],'#ff9f8a',r*.15);
}
function hero(x,ground,h,pose={}){
  if(shield>0&&(shield>.84||Math.floor(shield/.21)%2===0)){
    const y=ground-h*.5;
    oval(x,y,h*.595,h*.595,'#c8faff68','#faffff',3.5);
    oval(x,y,h*.638,h*.638,null,'#318ec6',1.5);
  }
  pondCast(cfg.player,x,ground,h,pose);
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
  const t=calm?0:now,elapsed=now-reactionAt;
  const laughing=reaction==='laugh'&&elapsed>=0&&elapsed<reactionSpan;
  const pulse=laughing?Math.abs(Math.sin(elapsed*(elapsed<1.6?15:19))):0;
  const move=laughing&&!calm?pulse:0;
  const cards=cfg.mode==='sort',lanes=cfg.mode==='dash';
  const cx=cards?191:158,ground=383;
  const catchBreath=laughing?clamp(Math.min(elapsed*8,(reactionSpan-elapsed)*5),0,1):0;
  const greet=intro&&!calm&&!laughing&&!lanes&&!cards?Math.max(0,Math.sin(t*1.83-.74))**4:0;
  const wave=lanes?Math.max(0,Math.cos(t*1.62))*.7:cards ? .28:0;
  const wind=calm?0:Math.sin(t*2.32);
  oval(202,389,152,21,null,'#fffceb97',1.7);
  if(cards){
    for(const s of [-1,1]){
      ctx.save();ctx.translate(197+s*90,316);ctx.rotate(s*.26);
      box(-37,-53,74,111,13,'#155269');
      box(-37,-56,74,110,13,s<0?'#21877d':'#fff2cd',ink,2.5);
      if(s<0){box(-30,-49,60,96,10,null,'#b0f6cfb5',1.5);pad(0,9,23);flower(0,-2,13)}
      else{
        groundShade(0,34,20);
        pondCast('frog',0,34,69,{still:'cover',cheer:.85,open:.67,tilt:.08});
        star(22,-30,10);star(-21,-23,5,white,1.4,4);
      }
      ctx.restore();
    }
  }else if(lanes){
    for(let k=0;k<3;k++){
      const y=242+k*18+4*wind;
      line([253,y,261,y+5,269,y],'#368d8869',3);
    }
    ctx.save();ctx.translate(76,284+wind*3);ctx.rotate(wind*.13);thorn(20);ctx.restore();
  }else{
    ctx.save();ctx.setLineDash([1,8]);ctx.strokeStyle='#23978d91';ctx.lineWidth=3.3;ctx.beginPath();
    ctx.moveTo(204,321);ctx.quadraticCurveTo(242,216,282,285);ctx.stroke();ctx.restore();
  }
  if(!cards)pad(272,374,56,false);
  pad(cx,ground,cards?89:93,true);
  if(!cards){
    const lift=lanes?22+13*wind:1.9+1.9*wind;
    groundShade(272,374,31-lift*.28);
    pondCast('egg',271,374-lift-6*move,89,{tilt:-.08+wind*.03,look:-.7,open:laughing ? .43:0});
  }
  groundShade(cx,ground,49-move*7);
  const bodyHeight=166;
  pondCast('frog',cx,ground-6*move,bodyHeight,{
    tilt:calm?0:wind*(intro ? .028:.017)+move*.044,
    fold:catchBreath, wave:laughing?0:wave*.28,
    lift:laughing?0:greet*.54,bend:move*.93,
    step:!laughing&&lanes?wind*.36:0,smile:1,
    look:!intro||laughing?0:.36*wind,closed:laughing&&pulse>.38,
    open:laughing ? .42+pulse*.58:happy ? .5:0
  });
  flower(cards?263:79,386,14);flower(cards?113:307,393,10);
  star(87,239+wind*3,12,lemon,1.6);
  star(316,253-wind*4,10,white,1.6,4);
  if(laughing){
    const y=246-7*move;
    for(const sign of [-1,1]){
      const a=cx+sign*31;
      line([a,y-8,a+sign*(9+4*move),y-18],ink,3);
      line([a+sign*5,y+2,a+sign*(19+5*move),y],ink,3);
    }
  }
  if(!intro&&recordCue>0)label('···',cx+50,245,25,ink);
}
