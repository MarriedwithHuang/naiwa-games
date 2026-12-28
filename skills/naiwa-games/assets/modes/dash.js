const mode=(()=>{
  let lane,x,rows,until,count,cool,first,caught;
  const center=l=>l===0?124:276;
  function init(){
    lane=0;x=center(0);rows=[];until=.05;count=cool=0;first=true;caught=-1;audio.sfx('launch')
  }
  function press(px,py,key){
    if(cool>0)return;
    const dest=key==='ArrowLeft'?0:key==='ArrowRight'?1:1-lane;
    if(lane===dest)return;
    cool=.13;lane=dest;audio.sfx('plop');
  }
  function step(dt){
    cool-=dt;x+=clamp(center(lane)-x,-1330*dt,1330*dt);
    until-=dt;
    if(until<=0){
      const safe=first?1:Math.floor(Math.random()*2);
      rows.push({y:43,safe,taken:false});first=false;
      until=Math.max(.88,1.53-time*.012);
    }
    const rate=Math.min(284,162+time*2.6);
    for(const row of rows){
      row.y+=rate*dt;
      if(row.taken||row.y<441)continue;
      const nearBad=Math.hypot(row.y-480,x-center(1-row.safe))<46;
      const nearGood=Math.hypot(row.y-480,x-center(row.safe))<42;
      if(nearBad){
        row.taken=true;
        if(!saveHit()){finish(false,'撞到刺球了，朝奶蛋那边走');return}
        shake=.14;
      }else if(nearGood){
        row.taken=true;count++;score++;chain++;caught=time;
        sparkle(x,395);audio.combo(chain);tell(chain>1?'连过 × '+chain:'接到了！',.48);
        if(count%5===0)protect()
      }else if(row.y>520){
        row.taken=true;chain=0;
      }
    }
    rows=rows.filter(row=>row.y<590);
  }
  function draw(){
    for(let l=0;l<2;l++){
      const ax=center(l);box(ax-60,101,120,430,52,l===lane?'#ffffe96b':'#408f9f25','#fffbe6b0',2);
      for(let i=0;i<8;i++){
        const y=125+((52*i+time*84)%381);line([ax-9,y,ax,y+5,ax+9,y],'#fffce592',2.2)
      }
    }
    const age=time-caught,held=clamp((.37-age)/.18,0,1);
    let reach=held,egg;
    for(const row of rows){
      if(row.taken||row.y<96)continue;
      const ax=center(row.safe),bx=center(1-row.safe),y=row.y;
      ctx.save();ctx.globalAlpha=clamp((y-96)/26,0,1);
      // The egg arcs around the face into the frog's arms. Score and
      // collision use the unmodified lane coordinates in step().
      const t=clamp((y-378)/63,0,1)*clamp((72-Math.abs(x-ax))/42,0,1);
      if(t>0){
        reach=Math.max(reach,t);
        egg={x:ax+(row.safe?1:-1)*34*Math.sin(Math.PI*t),base:y+25+17*t,h:53-26*t};
      }else{
        pondCast('egg',ax,y+25,53,{tilt:calm?0:.09*Math.sin(now*5),look:(x-ax)/180});
        star(ax+26,y-21,9.7,lemon,1.7);
      }
      ctx.translate(bx,y);ctx.rotate(calm?0:Math.sin(time*2)*.2);thorn(33);ctx.restore();
    }
    const delta=center(lane)-x;
    pad(x,510,47,true);
    groundShade(x,510,23);
    hero(x,510,78,{
      step:clamp(delta/120,-1,1),tilt:delta*.00112,open:cool>.02 ? .58:0,
      look:clamp(delta/80,-1,1),smile:1,fold:reach*.88,
      wave:reach||calm?0:.14+.07*Math.sin(now*4)
    });
    if(egg)pondCast('egg',egg.x,egg.base,egg.h,{smile:1});
    if(held>0)pondCast('egg',x,469+held*13.5,27*held,{smile:1});
  }
  return {subtitle:'奶蛙接奶蛋，小心刺球',rule:'点一下换道，接到 5 次有护盾',help:'点击换道 · 电脑可用方向键',action:'换 道',tip:'点任意处换道　·　也可按 ← 或 →',init,press,step,draw}
})();
