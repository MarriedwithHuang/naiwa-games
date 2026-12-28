const mode=(()=>{
  let lane,x,rows,until,count,cool,first;
  const center=l=>l===0?124:276;
  function init(){
    lane=0;x=center(0);rows=[];until=.05;count=cool=0;first=true;audio.sfx('launch')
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
        if(!saveHit()){finish(false,'撞到刺球了，跟着小蛙走');return}
        shake=.14;
      }else if(nearGood){
        row.taken=true;count++;score++;chain++;
        sparkle(x,450);if(chain%5!==3||!shortLaugh())audio.combo(chain);tell(chain>1?'连过 × '+chain:'接到了！',.48);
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
    for(const row of rows){
      if(row.taken||row.y<80)continue;
      const ax=center(row.safe),bx=center(1-row.safe),y=row.y;
      actor('frog',ax,y,26,.1*Math.sin(now*7),true);
      star(ax+30,y-19,11,lemon,1.7);
      ctx.save();ctx.translate(bx,y);ctx.rotate(Math.sin(time*2)*.2);
      star(0,0,33,'#25475c',2.5,10);oval(0,0,20,20,'#25475c');
      line([-8,-8,8,8],'#ff9f8a',5);line([-8,8,8,-8],'#ff9f8a',5);
      ctx.restore();
    }
    pad(x,506,43,true);
    hero(x,477+Math.sin(now*4)*2,30,(center(lane)-x)*.0019,cool>.02);
  }
  return {subtitle:'接住小蛙，躲开带刺的球',rule:'点一下换道，接到 5 次有护盾',help:'点击换道 · 电脑可用方向键',action:'换 道',tip:'点任意处换道　·　也可按 ← 或 →',init,press,step,draw}
})();
