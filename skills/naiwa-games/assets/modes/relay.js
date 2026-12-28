const mode=(()=>{
  let phase,x,jump,drift,hops,land,catchX;
  function init(){
    phase=-1.18;x=200+121*Math.sin(phase);jump=drift=hops=0;land=catchX=200;
    audio.sfx('launch')
  }
  function press(){
    if(jump||drift)return;
    jump=.001;catchX=x;audio.sfx('launch');
  }
  function step(dt){
    if(jump){
      jump+=dt/.47;
      if(jump<1)return;
      jump=0;const delta=Math.abs(catchX-200);
      if(delta>43){
        if(!saveHit()){finish(false,'落空了，等荷叶转黄再跳');return}
        land=200;shake=.08;
      }else{
        land=catchX;award(200,268,delta<=15);
      }
      hops++;drift=.001;
    }else if(drift){
      drift+=dt/.37;
      if(drift>=1){
        drift=0;phase=(hops%2?-1:1)*1.17;
        x=200+121*Math.sin(phase);
        if(hops%4===0)protect();
      }
    }else{
      phase+=dt*Math.min(3.25,1.28+hops*.105);
      x=200+121*Math.sin(phase);
    }
  }
  function draw(){
    const z=drift?1-(1-drift)**3:0,hit=Math.abs(x-200)<=43;
    const shift=drift?(land-200)*(1-z):0;
    const ax=drift?200+shift:x,ay=270+212*z;
    const y=drift?ay-35:447-212*jump-54*Math.sin(PI*jump);
    if(!drift){
      box(157,205,86,251,28,hit?'#fffcd878':'#ffffff36');
      ctx.save();ctx.setLineDash([7,9]);line([200,218,200,449],hit?'#248d69':'#3866739f',2.4);ctx.restore();
      line([172,282,161,269,172,256],ink,4);line([228,282,239,269,228,256],ink,4);
      pad(200,482,66);
      label(hit?'跳！':'等荷叶对齐',200,153,23,hit?'#116746':ink);
    }else{
      pad(200,482+z*220,66);
      pad(hops%2?88:312,58+z*212,55);
    }
    pad(ax,ay,56,hit||!!drift);
    const frogX=ax+(drift?50:0),frogY=ay-36-(drift?Math.sin(PI*z)*39:0);
    actor('frog',frogX,frogY,drift?25:36,.08*Math.sin(now*6),hit);
    if(!drift&&hit){star(ax,ay-94,11,lemon,1.6)}
    if(!jump&&!drift)oval(200,476,24,5,'#113f5036');
    hero(200,y,34,Math.sin(PI*jump)*.18,jump>0,jump?1+.08*Math.sin(jump*PI):drift?1-.16*Math.sin(drift*PI):1+.025*Math.sin(now*5));
  }
  return {subtitle:'对准了，跳到搭档身边',rule:'荷叶转黄时点一下，正中得 2 分',action:'跳 一 下',help:'轻点按钮或按空格起跳',tip:'连跳四次得护盾　·　空格起跳',init,press,step,draw}
})();
