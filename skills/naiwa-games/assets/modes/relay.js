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
    const arc=Math.sin(PI*jump);
    const foot=drift?ay:482-212*jump-54*arc;
    const tick=calm?0:now;
    if(!drift){
      box(157,205,86,251,28,hit?'#fffcd878':'#ffffff36');
      ctx.save();ctx.setLineDash([7,9]);line([200,218,200,449],hit?'#248d69':'#3866739f',2.4);ctx.restore();
      line([172,282,161,269,172,256],ink,4);line([228,282,239,269,228,256],ink,4);
      pad(200,482,66);
      if(!jump)label(hit?'跳！':'等荷叶对齐',200,153,23,hit?'#116746':ink);
    }else{
      ctx.save();
      ctx.globalAlpha=clamp(1-z/.22,0,1);
      pad(200,482+z*220,66);
      ctx.globalAlpha=clamp((z-.23)/.22,0,1);
      pad(hops%2?88:312,58+z*212,55);
      ctx.restore();
    }
    pad(ax,ay,56,hit||!!drift);
    // Clear the landing spot as the frog approaches. The landing window
    // and the two original flight timings stay independent of the artwork.
    const step=drift?1:clamp((jump-.25)/.55,0,1);
    const side=drift?(land>=200?1:-1):(ax>=200?1:-1);
    const dx=step*step*(3-2*step)*48*side;
    const eggX=clamp(ax+dx,42,358);
    const eggY=ay-4-20*Math.sin(PI*step)-(drift?Math.sin(PI*z)*18:0);
    if(step>.2)pad(eggX,ay,24,true);
    groundShade(eggX,ay,19);
    pondCast('egg',eggX,eggY,52-7*step,{tilt:.055*Math.sin(tick*6),look:clamp((200-ax)/84,-1,1),smile:hit?1:0});
    if(!drift&&hit&&!jump)star(ax,ay-76,10,lemon,1.6);
    if(!jump)groundShade(200,foot,26);
    hero(200,foot,86,{
      bend:drift?Math.sin(drift*PI)*1.25:0,
      tilt:arc*.075,open:arc*.84,lift:arc,look:clamp((ax-200)/110,-1,1),
      smile:hit?1:0,step:drift?Math.sin(PI*z)*.36:0
    });
  }
  return {subtitle:'帮奶蛙跳到奶蛋身边',rule:'荷叶转黄时点一下，正中得 2 分',action:'跳 一 下',help:'轻点按钮或按空格起跳',tip:'连跳四次得护盾　·　空格起跳',init,press,step,draw}
})();
