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
        audio.combo(chain);
        tell('配对成功 +'+add,.44);
      }else{chain=0;audio.sfx('hurt');tell('再看看',.48)}
      open=[];delay=0;
    }
  }
  const names=['挥手','抱蛋','摘星','玩水','戴花','晚安'];
  const paint=['#d9f5cb','#ffe2ba','#fff1ac','#cdefff','#ffe1e9','#e7e3ff'];
  const poses=[
    {wave:1,smile:1,tilt:-.065},{fold:1,smile:.3},{cheer:.85,open:.67,tilt:.08},
    {lift:.68,open:.36},{wave:.24,smile:1,tilt:-.13},{closed:true,fold:.62,tilt:.17}
  ];
  function droplet(x,y,r){
    ctx.save();ctx.translate(x,y);ctx.scale(r,r);
    ctx.beginPath();ctx.moveTo(0,-1.4);ctx.bezierCurveTo(2,1.26,-2,1.26,0,-1.4);
    pathPaint('#5dbeef','#286994',.14);oval(-.24,-.16,.13,.24,white);ctx.restore();
  }
  function icon(id,x,y){
    groundShade(x,y+25,21);
    pondCast('frog',x,y+25,62,{still:names[id],...poses[id]});
    switch(id){
      case 0:
        line([x+20,y-35,x+21,y-41],'#27765e',2.4);
        line([x+25,y-32,x+30,y-36],'#27765e',2.4);break;
      case 1:
        oval(x,y+2,13,4,'#895a2229');
        pondCast('egg',x,y+3,25,{still:'egg'});
        if(!sprites.frog)for(const sign of [-1,1])oval(x+sign*10,y-8,2.4,2.8,'#64522e');
        break;
      case 2:
        star(x+19,y-31,12,'#ffb831',1.6);star(x-25,y-23,5,white,1.2,4);break;
      case 3:
        droplet(x-19,y-28,10);droplet(x+17,y-30,6);
        line([x-22,y+7,x-18,y+5,x-14,y+7,x-10,y+5],'#328ccc',2);break;
      case 4:
        flower(x+9,y-34,10.5);flower(x-16,y+11,6);break;
      case 5:
        ctx.save();ctx.translate(x-18,y-30);
        ctx.beginPath();ctx.moveTo(1,-11);
        ctx.bezierCurveTo(-15,-11,-15,11,0,11);
        ctx.quadraticCurveTo(9,11,11,1);
        ctx.bezierCurveTo(2,6,-5,-4,1,-11);
        ctx.closePath();pathPaint('#8c7acd',ink,1.4);
        ctx.restore();label('z',x+22,y-32,14,'#5a468a');break;
    }
    label(names[id],x,y+39,13);
  }
  function draw(){
    label('已配 '+(done.size/2)+' / 6',86,143,17);
    label('剩余 '+Math.ceil(left)+' 秒',311,143,17,left<10?'#a23132':ink);
    const watching=open.length?open[open.length-1]:focus;
    const look=open.length||keyboard?(X(watching)-200)/150:0;
    groundShade(200,163,18);
    hero(200,163,47,{look,tilt:look*.087,wave:!begun ? .87+(calm?0:.13*Math.sin(now*6)):0,
      cheer:note.startsWith('配对')&&effect>0 ? .92:0,open:open.length>0 ? .5:0});
    box(44,565,312,12,6,'#42879766');if(left>0)box(44,565,312*left/55,12,6,left<10?'#eb6655':lemon);
    for(const i of cards.keys()){
      const x=X(i),y=Y(i),ok=done.has(i),up=open.includes(i);
      const fill=ok||up?paint[cards[i]]:'#258e87';
      box(x-40,y-48,80,106,16,'#185767');
      box(x-40,y-53,80,106,16,fill,keyboard&&i===focus?'#ff711f':ok?'#217361':ink,keyboard&&i===focus?4.6:2.4);
      if(ok||up){
        icon(cards[i],x,y);
        if(ok){
          oval(x+27,y+38,8.6,8.6,'#217d62');
          line([x+23,y+38,x+26,y+41,x+31,y+35],white,2.1);
        }
      }else{
        box(x-33,y-46,66,92,12,null,'#b3efcc77',1.4);
        pad(x,y+5,22);flower(x-1,y-6,11)
      }
    }
    label(!begun?'翻开第一张后开始计时':'连续配对，最多加 4 分',200,608,16);
  }
  return {subtitle:'记住奶蛙的六种动作',rule:'55 秒内翻出 6 对相同的奶蛙',help:'轻点翻牌 · 方向键选牌 · 空格翻开',action:'',tip:'点选两张牌 · 方向键选牌 · 空格翻开',init,press,step,draw}
})();
