import type { GameDesign } from "@/lib/ai";

type Cfg = {
  genre: string;
  difficulty: string;
  levels: number;
  palette: { name: string; bg: [string, string]; accent: string; accent2: string; glow: string };
  seed: number;
  playerColor: string;
  enemyColor: string;
  speed: number;
  gravity: number;
  fireRate: number;
  enemyRate: number;
  title: string;
  lang: string;
};

/**
 * يبني ملف HTML واحد مستقل يحتوي لعبة Canvas حقيقية قابلة للعب
 * باللمس ولوحة المفاتيح، بأربعة أنماط لعب مختلفة.
 */
export function buildGameCode(cfg: Cfg, design: GameDesign): string {
  const CFG = JSON.stringify(cfg);
  const DESIGN = JSON.stringify({
    title: design.title,
    world: design.world,
    levels: design.levels.map((l) => ({ id: l.id, name: l.name, objective: l.objective })),
    characters: design.characters.map((c) => ({ name: c.name, role: c.role, ability: c.ability })),
  });

  const script = [
    "var CFG=" + CFG + ";",
    "var DESIGN=" + DESIGN + ";",
    "(function(){",
    "'use strict';",
    "var cv=document.getElementById('c'),cx=cv.getContext('2d');",
    "var W=0,H=0,DPR=Math.min(window.devicePixelRatio||1,2);",
    "function resize(){W=window.innerWidth;H=window.innerHeight;cv.width=W*DPR;cv.height=H*DPR;cv.style.width=W+'px';cv.style.height=H+'px';cx.setTransform(DPR,0,0,DPR,0,0);}",
    "window.addEventListener('resize',resize);resize();",
    "function rnd(){CFG.seed=(CFG.seed*1664525+1013904223)%4294967296;return CFG.seed/4294967296;}",
    "var store={get:function(k){try{return localStorage.getItem(k)||0}catch(e){return 0}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};",
    "var state='menu',score=0,best=+store.get('gv_best_'+CFG.title),lives=3,level=1,kills=0,need=10,t=0,shake=0;",
    "var P={x:0,y:0,vx:0,vy:0,w:34,h:34,onGround:false,cool:0,inv:0};",
    "var ents=[],parts=[],stars=[],coins=[],bullets=[],ebullets=[],plats=[],dist=0;",
    "var keys={};",
    "for(var i=0;i<90;i++)stars.push({x:rnd(),y:rnd(),s:rnd()*1.8+0.4,sp:rnd()*0.4+0.1});",
    "var touch={x:null,y:null,down:false};",
    "function px(e){return e.touches&&e.touches[0]?e.touches[0].clientX:e.clientX;}",
    "function py(e){return e.touches&&e.touches[0]?e.touches[0].clientY:e.clientY;}",
    "cv.addEventListener('touchstart',function(e){e.preventDefault();touch.down=true;touch.x=px(e);touch.y=py(e);tap();},{passive:false});",
    "cv.addEventListener('touchmove',function(e){e.preventDefault();touch.x=px(e);touch.y=py(e);},{passive:false});",
    "cv.addEventListener('touchend',function(e){e.preventDefault();touch.down=false;},{passive:false});",
    "cv.addEventListener('mousedown',function(e){touch.down=true;touch.x=px(e);touch.y=py(e);tap();});",
    "cv.addEventListener('mousemove',function(e){if(touch.down){touch.x=px(e);touch.y=py(e);}});",
    "window.addEventListener('mouseup',function(){touch.down=false;});",
    "window.addEventListener('keydown',function(e){keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].indexOf(e.code)>=0)e.preventDefault();if(state!=='play')tap();});",
    "window.addEventListener('keyup',function(e){keys[e.code]=false;});",
    "function tap(){if(state==='menu'){startGame();}else if(state==='over'||state==='win'){level=1;score=0;lives=3;startGame();}else if(state==='levelup'){nextLevel();}else if(CFG.genre==='platformer'){jump();}}",
    "function burst(x,y,col,n){for(var i=0;i<n;i++){var a=rnd()*6.28,s=rnd()*4+1;parts.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:rnd()*30+20,c:col,r:rnd()*3+1});}}",
    "function resetLevel(){ents=[];bullets=[];ebullets=[];coins=[];plats=[];parts=[];kills=0;dist=0;need=8+level*3;P.x=W/2;P.y=H-90;P.vx=0;P.vy=0;P.inv=60;",
    "if(CFG.genre==='platformer'){var x=0,y=H-70;plats.push({x:0,y:y,w:W,h:40});x=140;",
    "while(x<W*3){var w=60+rnd()*90;plats.push({x:x,y:y,w:w,h:16});if(rnd()>0.55)coins.push({x:x+w/2,y:y-46,got:false});y=Math.max(120,Math.min(H-90,y+(rnd()*160-80)));x+=w+50+rnd()*60;} }",
    "if(CFG.genre==='explorer'){for(var k=0;k<need;k++)coins.push({x:rnd()*(W-60)+30,y:rnd()*(H-160)+60,got:false});for(var e=0;e<3+level;e++)ents.push({x:rnd()*W,y:rnd()*H*0.6,vx:(rnd()-0.5)*2,vy:(rnd()-0.5)*2,r:14,t:'rover'});} }",
    "function startGame(){state='play';resetLevel();hud();}",
    "function nextLevel(){level++;if(level>CFG.levels){win();}else{resetLevel();state='play';hud();}}",
    "function win(){state='win';save();}",
    "function over(){state='over';save();}",
    "function save(){if(score>best){best=score;store.set('gv_best_'+CFG.title,best);}hud();}",
    "function hit(){if(P.inv>0)return;lives--;P.inv=90;shake=14;burst(P.x,P.y,'#ff4d6d',26);if(lives<=0)over();hud();}",
    "function jump(){if(P.onGround||CFG.genre==='platformer'){P.vy=-13.5;P.onGround=false;burst(P.x,P.y+16,CFG.palette.accent,8);}}",
    "function hud(){var el=document.getElementById('hud');el.innerHTML='<span>النقاط '+score+'</span><span>المرحلة '+level+'/'+CFG.levels+'</span><span>'+'❤'.repeat(Math.max(0,lives))+'</span><span>أفضل '+best+'</span>';}",
    "function spawn(){",
    "if(CFG.genre==='shooter'){if(t%Math.max(14,CFG.enemyRate-level*4)===0){ents.push({x:rnd()*(W-40)+20,y:-30,vx:(rnd()-0.5)*2,vy:1.2+level*0.25+CFG.speed*0.2,r:15,t:'foe',ph:rnd()*6});}}",
    "if(CFG.genre==='racer'){if(t%Math.max(20,60-level*4)===0){var lane=Math.floor(rnd()*4);ents.push({x:W*0.18+lane*(W*0.64/3),y:-60,vx:0,vy:3+level*0.5+CFG.speed,r:16,t:'car',lane:lane});}if(t%44===0){coins.push({x:W*0.18+Math.floor(rnd()*4)*(W*0.64/3),y:-30,got:false});}}",
    "if(CFG.genre==='explorer'){if(ents.length<2+level&&t%100===0){ents.push({x:rnd()*W,y:-20,vx:(rnd()-0.5)*2.2,vy:1+rnd()*1.2,r:13,t:'rover'});}}",
    "if(CFG.genre==='platformer'){if(t%70===0&&dist<W*3){ents.push({x:dist+W+40,y:H-120,vx:-1.6-level*0.2,vy:0,r:13,t:'foe'});}}",
    "}",
    "function drawBg(){var g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,CFG.palette.bg[0]);g.addColorStop(1,CFG.palette.bg[1]);cx.fillStyle=g;cx.fillRect(0,0,W,H);",
    "cx.save();for(var i=0;i<stars.length;i++){var s=stars[i];var y=((s.y*H+t*s.sp*(CFG.genre==='racer'?6:1))%(H+20));cx.globalAlpha=0.25+s.s*0.3;cx.fillStyle=i%7===0?CFG.palette.accent:'#ffffff';cx.fillRect(s.x*W,y,s.s,s.s);}cx.restore();",
    "if(CFG.genre==='racer'){cx.fillStyle='rgba(255,255,255,0.06)';cx.fillRect(W*0.14,0,W*0.72,H);cx.strokeStyle='rgba(255,255,255,0.35)';cx.lineWidth=3;cx.setLineDash([26,26]);cx.lineDashOffset=-t*6;",
    "for(var l=1;l<4;l++){cx.beginPath();cx.moveTo(W*0.14+l*(W*0.72/4),0);cx.lineTo(W*0.14+l*(W*0.72/4),H);cx.stroke();}cx.setLineDash([]);}",
    "}",
    "function drawPlayer(){cx.save();cx.translate(P.x,P.y);if(P.inv>0&&Math.floor(t/4)%2===0)cx.globalAlpha=0.35;",
    "cx.shadowColor=CFG.palette.glow;cx.shadowBlur=22;cx.fillStyle=CFG.playerColor;",
    "if(CFG.genre==='shooter'){cx.beginPath();cx.moveTo(0,-20);cx.lineTo(16,16);cx.lineTo(0,8);cx.lineTo(-16,16);cx.closePath();cx.fill();cx.fillStyle='rgba(255,255,255,0.85)';cx.beginPath();cx.arc(0,-2,5,0,6.3);cx.fill();}",
    "else if(CFG.genre==='racer'){cx.fillRect(-16,-24,32,48);cx.fillStyle='rgba(10,14,26,0.85)';cx.fillRect(-11,-12,22,16);cx.fillStyle=CFG.palette.accent;cx.fillRect(-19,-20,5,10);cx.fillRect(14,-20,5,10);}",
    "else{cx.beginPath();cx.arc(0,0,16,0,6.3);cx.fill();cx.fillStyle='#08080f';cx.beginPath();cx.arc(-5,-4,3.4,0,6.3);cx.arc(6,-4,3.4,0,6.3);cx.fill();}",
    "cx.restore();}",
    "function update(){",
    "t++;if(shake>0)shake*=0.86;",
    "if(state!=='play')return;",
    "if(P.inv>0)P.inv--;",
    "if(P.cool>0)P.cool--;",
    "var kx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0);",
    "if(CFG.genre==='platformer'){P.vx=kx*5.2;P.vy+=CFG.gravity;if(P.vy>16)P.vy=16;P.x+=P.vx;P.y+=P.vy;P.onGround=false;",
    "for(var i=0;i<plats.length;i++){var p=plats[i];if(P.x>p.x-14&&P.x<p.x+p.w+14&&P.y+16>p.y&&P.y+16<p.y+p.h+18&&P.vy>=0){P.y=p.y-16;P.vy=0;P.onGround=true;}}",
    "if(P.y>H+80){hit();P.x=Math.max(60,P.x-260);P.y=60;P.vy=0;}",
    "dist+=P.vx*0.6;if(P.x<40)P.x=40;if(P.x>W*3-40){nextLevel();return;} }",
    "else if(CFG.genre==='racer'){var target=touch.x!==null&&touch.down?touch.x:P.x+kx*8;P.x+=(target-P.x)*0.22;P.x=Math.max(W*0.16,Math.min(W*0.84,P.x));P.y=H-90;dist+=6+level*0.8;}",
    "else{var tx=touch.x!==null&&touch.down?touch.x:P.x+kx*7;var ty=touch.y!==null&&touch.down?touch.y:P.y;P.x+=(tx-P.x)*0.24;P.y+=(ty-P.y)*0.24;",
    "if(CFG.genre==='shooter'){P.y=Math.max(H*0.35,Math.min(H-40,P.y));P.x=Math.max(20,Math.min(W-20,P.x));if(P.cool<=0){bullets.push({x:P.x,y:P.y-20,vy:-11});if(level>2)bullets.push({x:P.x-12,y:P.y-12,vy:-11});if(level>4)bullets.push({x:P.x+12,y:P.y-12,vy:-11});P.cool=CFG.fireRate;}}",
    "else{P.x=Math.max(20,Math.min(W-20,P.x));P.y=Math.max(40,Math.min(H-40,P.y));}}",
    "spawn();",
    "for(var b=bullets.length-1;b>=0;b--){var bu=bullets[b];bu.y+=bu.vy;if(bu.y<-20)bullets.splice(b,1);}",
    "for(var e=ebullets.length-1;e>=0;e--){var eb=ebullets[e];eb.x+=eb.vx;eb.y+=eb.vy;if(eb.y>H+20||eb.y<-20)ebullets.splice(e,1);else if(Math.hypot(eb.x-P.x,eb.y-P.y)<20){ebullets.splice(e,1);hit();}}",
    "for(var k=ents.length-1;k>=0;k--){var en=ents[k];",
    "if(en.t==='foe'){en.y+=en.vy;en.x+=Math.sin(t*0.05+en.ph||0)*1.4+ (en.vx||0);if(CFG.genre==='shooter'&&rnd()>0.995)ebullets.push({x:en.x,y:en.y,vx:0,vy:4+level*0.3});}",
    "else if(en.t==='car'){en.y+=en.vy;}",
    "else if(en.t==='rover'){en.x+=en.vx;en.y+=en.vy;if(en.x<10||en.x>W-10)en.vx*=-1;if(en.y<10||en.y>H-10)en.vy*=-1;var dx=P.x-en.x,dy=P.y-en.y,d=Math.hypot(dx,dy)||1;en.vx+=dx/d*0.028;en.vy+=dy/d*0.028;var sp=Math.hypot(en.vx,en.vy);if(sp>2.3){en.vx*=2.3/sp;en.vy*=2.3/sp;}}",
    "if(en.y>H+60||en.x<-80||en.x>W*3+80){ents.splice(k,1);continue;}",
    "var rad=en.r+16;for(var q=bullets.length-1;q>=0;q--){if(Math.hypot(bullets[q].x-en.x,bullets[q].y-en.y)<rad){bullets.splice(q,1);ents.splice(k,1);kills++;score+=10*level;burst(en.x,en.y,CFG.enemyColor,18);shake=6;if(kills>=need&&CFG.genre==='shooter'){score+=100;state='levelup';save();}break;}}",
    "if(ents[k]&&Math.hypot(ents[k].x-P.x,ents[k].y-P.y)<rad){if(CFG.genre==='explorer'||CFG.genre==='platformer'){hit();ents.splice(k,1);}else{hit();ents.splice(k,1);}} }",
    "for(var c=coins.length-1;c>=0;c--){var co=coins[c];if(CFG.genre==='racer'){co.y+=6+level*0.4;}var cxx=co.x-(CFG.genre==='platformer'?dist*0.6:0);",
    "if(!co.got&&Math.hypot(cxx-P.x,co.y-P.y)<26){co.got=true;coins.splice(c,1);score+=25;burst(cxx,co.y,CFG.palette.glow,14);",
    "if(CFG.genre==='shooter'||CFG.genre==='explorer'){kills++;if(kills>=need){score+=100;state='levelup';save();}}}}",
    "if(CFG.genre==='racer'&&dist>level*2400){score+=100;state='levelup';save();}",
    "for(var pp=parts.length-1;pp>=0;pp--){var pa=parts[pp];pa.x+=pa.vx;pa.y+=pa.vy;pa.vy+=0.06;pa.l--;if(pa.l<=0)parts.splice(pp,1);}",
    "hud();}",
    "function draw(){cx.save();if(shake>0.5)cx.translate((rnd()-0.5)*shake,(rnd()-0.5)*shake);",
    "drawBg();",
    "if(state==='play'||state==='levelup'){",
    "if(CFG.genre==='platformer'){cx.save();cx.translate(-dist*0.6,0);cx.fillStyle='rgba(255,255,255,0.10)';",
    "for(var i=0;i<plats.length;i++){var p=plats[i];cx.fillRect(p.x,p.y,p.w,p.h);cx.fillStyle=CFG.palette.accent;cx.fillRect(p.x,p.y,p.w,3);cx.fillStyle='rgba(255,255,255,0.10)';}cx.restore();}",
    "cx.fillStyle=CFG.palette.glow;for(var c2=0;c2<coins.length;c2++){var co2=coins[c2];if(co2.got)continue;var yy=co2.y+Math.sin(t*0.08+c2)*4;cx.save();cx.translate(co2.x-(CFG.genre==='platformer'?dist*0.6:0),yy);cx.rotate(t*0.05);cx.shadowColor=CFG.palette.glow;cx.shadowBlur=16;cx.fillRect(-6,-6,12,12);cx.restore();}",
    "for(var b2=0;b2<bullets.length;b2++){cx.fillStyle='#ffffff';cx.shadowColor=CFG.palette.accent;cx.shadowBlur=12;cx.fillRect(bullets[b2].x-2,bullets[b2].y-10,4,14);cx.shadowBlur=0;}",
    "for(var e2=0;e2<ebullets.length;e2++){cx.fillStyle=CFG.enemyColor;cx.beginPath();cx.arc(ebullets[e2].x,ebullets[e2].y,5,0,6.3);cx.fill();}",
    "cx.save();if(CFG.genre==='platformer')cx.translate(-dist*0.6,0);",
    "for(var k2=0;k2<ents.length;k2++){var en2=ents[k2];cx.save();cx.translate(en2.x,en2.y);cx.shadowColor=CFG.enemyColor;cx.shadowBlur=18;cx.fillStyle=CFG.enemyColor;",
    "if(en2.t==='car'){cx.fillRect(-15,-22,30,44);cx.fillStyle='rgba(8,10,20,0.8)';cx.fillRect(-10,-10,20,14);}else{cx.beginPath();cx.moveTo(0,16);cx.lineTo(14,-14);cx.lineTo(0,-6);cx.lineTo(-14,-14);cx.closePath();cx.fill();}cx.restore();}",
    "cx.restore();",
    "cx.save();if(CFG.genre==='platformer')cx.translate(-dist*0.6,0);drawPlayer();cx.restore();",
    "for(var p3=0;p3<parts.length;p3++){var pa3=parts[p3];cx.globalAlpha=Math.max(0,pa3.l/40);cx.fillStyle=pa3.c;cx.fillRect(pa3.x,pa3.y,pa3.r,pa3.r);}cx.globalAlpha=1;",
    "cx.fillStyle='rgba(255,255,255,0.55)';cx.font='600 12px system-ui';cx.textAlign='center';cx.fillText(DESIGN.levels[level-1]?DESIGN.levels[level-1].objective:'',W/2,H-14);",
    "}",
    "cx.restore();",
    "var ov=document.getElementById('overlay');var html='';",
    "if(state==='menu'){html='<h1>'+CFG.title+'</h1><p class=sub>'+DESIGN.world.biome+' — عالم '+DESIGN.world.name+'</p><p class=meta>الصعوبة: '+CFG.difficulty+' · '+CFG.levels+' مراحل · '+DESIGN.characters[0].name+'</p><button class=btn onclick=\"document.getElementById(\\'c\\').dispatchEvent(new MouseEvent(\\'mousedown\\'))\">ابدأ اللعب</button><p class=hint>اسحب بإصبعك للتحكم · مسافة للقفز · أسهم للاتجاه</p>';}",
    "else if(state==='levelup'){html='<h2>أحسنت! اكتملت المرحلة '+level+'</h2><p class=sub>النقاط '+score+'</p><button class=btn onclick=\"document.getElementById(\\'c\\').dispatchEvent(new MouseEvent(\\'mousedown\\'))\">المرحلة التالية</button>';}",
    "else if(state==='over'){html='<h2>انتهت اللعبة</h2><p class=sub>النقاط '+score+' · الأفضل '+best+'</p><button class=btn onclick=\"document.getElementById(\\'c\\').dispatchEvent(new MouseEvent(\\'mousedown\\'))\">إعادة المحاولة</button>';}",
    "else if(state==='win'){html='<h2>🏆 أنهيت كل المراحل!</h2><p class=sub>النقاط النهائية '+score+'</p><button class=btn onclick=\"document.getElementById(\\'c\\').dispatchEvent(new MouseEvent(\\'mousedown\\'))\">العب مرة أخرى</button>';}",
    "ov.innerHTML=html;ov.className=html?'show':'';",
    "requestAnimationFrame(draw);}",
    "function loop(){update();requestAnimationFrame(loop);}",
    "P.x=W/2;P.y=H-90;hud();loop();draw();",
    "})();",
  ].join("\n");

  const css = [
    "*{margin:0;padding:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent}",
    "html,body{height:100%;overflow:hidden;background:#06060c;font-family:'Tajawal','Cairo',system-ui,sans-serif;color:#fff}",
    "#c{display:block;touch-action:none}",
    "#hud{position:fixed;top:0;left:0;right:0;display:flex;gap:8px;justify-content:center;padding:10px 12px calc(10px + env(safe-area-inset-top));font-size:12px;font-weight:700;z-index:5;pointer-events:none}",
    "#hud span{background:rgba(10,8,20,.72);border:1px solid rgba(168,85,247,.4);padding:5px 10px;border-radius:999px;backdrop-filter:blur(6px)}",
    "#overlay{position:fixed;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:28px;background:radial-gradient(circle at 50% 30%,rgba(124,58,237,.35),rgba(4,4,10,.94) 70%);z-index:9}",
    "#overlay.show{display:flex}",
    "#overlay h1{font-size:34px;letter-spacing:-.5px;background:linear-gradient(90deg," + cfg.palette.accent + "," + cfg.palette.accent2 + ");-webkit-background-clip:text;background-clip:text;color:transparent}",
    "#overlay h2{font-size:26px;color:" + cfg.palette.accent + "}",
    ".sub{opacity:.85;font-size:15px;max-width:34ch;line-height:1.7}",
    ".meta{font-size:12px;opacity:.6}",
    ".hint{font-size:11px;opacity:.5;max-width:30ch;line-height:1.8}",
    ".btn{margin-top:6px;border:0;cursor:pointer;font-family:inherit;font-weight:800;font-size:16px;color:#07060d;padding:13px 34px;border-radius:999px;background:linear-gradient(120deg," + cfg.palette.accent + "," + cfg.palette.glow + ");box-shadow:0 10px 30px " + cfg.palette.accent + "55}",
    ".btn:active{transform:scale(.96)}",
  ].join("\n");

  return [
    "<!DOCTYPE html>",
    '<html lang="ar" dir="rtl">',
    "<head>",
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover" />',
    "<title>" + cfg.title + " — GameVerse AI</title>",
    "<style>" + css + "</style>",
    "</head>",
    "<body>",
    '<div id="hud"></div>',
    '<canvas id="c"></canvas>',
    '<div id="overlay"></div>',
    "<!-- GameVerse AI · مولّد من وصف نصي · البذرة " + cfg.seed + " · نمط " + cfg.genre + " -->",
    "<script>" + script + "</script>",
    "</body>",
    "</html>",
  ].join("\n");
}
