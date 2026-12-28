const mode=(()=>{
  let cards,open,done,delay,left,focus,begun,keyboard;
  const X=i=>62+(i%4)*92,Y=i=>225+Math.floor(i/4)*121;
  function init(){
    cards=Array.from({length:12},(_,i)=>i%6);
    for(let i=11;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]]}
    open=[];done=new Set();delay=focus=0;left=55;begun=keyboard=false;
    audio.sfx('plop');
  }
  function press(px,py,key){
    if(delay>0)return;
    let i=focus;keyboard=key!=='pointer';
    if(key==='pointer'){
      i=cards.findIndex((_,j)=>Math.abs(px-X(j))<41&&Math.abs(py-Y(j))<53);
      if(i===-1)return;focus=i
    }else if(key.startsWith('Arrow')){
      focus=(12+focus+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4}[key]||0))%12;
      return
    }
    if(done.has(i)||open.includes(i))return;
    begun=true;open.push(i);audio.sfx('tap');if(open.length===2)delay=.44;
  }
  function step(dt){
    if(!begun)return;
    if(!delay||open.length!==2||cards[open[0]]!==cards[open[1]])left=Math.max(0,left-dt);
    if(left<=0){finish(false,'时间到，还差 '+(6-done.size/2)+' 对');return}
    if(delay>0){
      delay-=dt;
      if(delay>0)return;
      const [a,b]=open;
      if(cards[a]===cards[b]){
        done.add(a);done.add(b);chain++;const add=Math.min(4,chain);score+=add;
        sparkle(X(a),Y(a));sparkle(X(b),Y(b));
        if(done.size===12){score+=Math.floor(left);finish(true,'用时 '+(55-left).toFixed(1)+' 秒，剩余时间加分');return}
        if(cards[a]!==1||!shortLaugh())audio.combo(chain);
        tell('配对成功 +'+add,.44);
      }else{chain=0;audio.sfx('hurt');tell('再看看',.48)}
      open=[];delay=0;
    }
  }
  function icon(id,x,y){
    if(id<2){actor(id?'frog':'egg',x,y,31,0,id===1);return}
    if(id===2){star(x,y,29,lemon,2.5);return}
    if(id===3){
      ctx.beginPath();ctx.moveTo(x,y-29);ctx.bezierCurveTo(x+64,y+42,x-64,y+42,x,y-29);
      pathPaint('#75ccf3',ink,2.6);oval(x-6,y+4,4,6,white);return
    }
    if(id===4){flower(x,y,26);return}
    ctx.beginPath();ctx.arc(x,y,25,-.29*PI,1.3*PI);
    ctx.quadraticCurveTo(x-2,y+19,x+15.3,y-19.75);pathPaint('#fdb144',ink,2.6);
    star(x+15,y-9,10,'#ffcf42',1.6,4)
  }
  function draw(){
    label('已配 '+(done.size/2)+' / 6',89,142,17);
    label('剩余 '+Math.ceil(left)+' 秒',308,142,17,left<10?'#a23132':ink);
    box(44,565,312,12,6,'#42879766');if(left>0)box(44,565,312*left/55,12,6,left<10?'#eb6655':lemon);
    for(const i of cards.keys()){
      const x=X(i),y=Y(i),ok=done.has(i),up=open.includes(i);
      const fill=ok?'#c6f6ba':up?'#fff9d3':'#258e87';
      box(x-40,y-48,80,106,16,'#185767');
      box(x-40,y-53,80,106,16,fill,keyboard&&i===focus?'#ff711f':ink,keyboard&&i===focus?4.6:2.4);
      if(ok||up){
        icon(cards[i],x,y);
        if(ok)line([x+15,y+33,x+21,y+39,x+32,y+26],'#207258',3.5);
      }else{
        box(x-33,y-46,66,92,12,null,'#b3efcc77',1.4);
        pad(x,y+5,22);flower(x-1,y-6,11)
      }
    }
    label(!begun?'翻开第一张后开始计时':'连续配对，最多加 4 分',200,608,16);
  }
  return {subtitle:'找出藏在荷叶里的好朋友',rule:'55 秒内翻出 6 对相同图案',help:'轻点翻牌 · 方向键选牌 · 空格翻开',action:'',tip:'点选两张牌 · 方向键选牌 · 空格翻开',init,press,step,draw}
})();
