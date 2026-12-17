import {methods,scenes,experiment,exact} from './physics.mjs';
const $=id=>document.getElementById(id), T=18, colors=['#64ebdf','#ffc266'];
const canvases=[$('view0'),$('view1')];
let frame=0,h,key,n,paths,ref,extent,lo,hi,run=false,last,acc=0;
for(const [i,id] of ['left','right'].entries()){
  for(const [k,label] of Object.entries(methods)) $(id).add(new Option(label,k));
  $(id).value=i?'symplectic':'explicit';
}
function playing(next){
  run=next;last=undefined;acc=0;
  $('play').textContent=next?'一時停止':'再生';
  $('play').setAttribute('aria-pressed',String(next));
}
function build(){
  playing(false);frame=0;key=$('scene').value;h=Number($('dt').value);n=Math.round(T/h);$('scrub').max=n;
  const sel=[$('left').value,$('right').value];
  paths=sel.map(m=>experiment(m,key,h,n));
  ref=exact(key,0)?Array.from({length:n+1},(_,i)=>exact(key,i*h)):null;
  const states=paths.flat();
  const maxCoord=Math.max(...states.map(q=>Math.max(Math.abs(q[0]),Math.abs(q[1]))));
  extent=Math.max(scenes[key].extent,Math.ceil(2*maxCoord)*0.5+.15);
  const vals=states.map(q=>q[4]);
  lo=Math.min(0,...vals);hi=Math.max(0,...vals);
  const span=Math.max(.001,hi-lo);
  lo-=span*.12;hi+=span*.12;
  if(hi-lo<.001){lo=-.0005;hi=.0005;}
  $('left-name').textContent=methods[sel[0]];$('right-name').textContent=methods[sel[1]];
  $('basis').textContent=scenes[key].equation+' ｜ '+scenes[key].goal;
  $('status').textContent='範囲 ±'+extent.toFixed(2);
  render();
}
function curve(c,path,count,X,Y,color,width,dash=[]){
  c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);
  for(let i=0;i<=count;i++){const xy=path[i];if(!i)c.moveTo(X(xy[0]),Y(xy[1]));else c.lineTo(X(xy[0]),Y(xy[1]));}
  c.stroke();c.setLineDash([]);
}
function view(canvas,i){
  const c=canvas.getContext('2d'),w=canvas.width,hh=canvas.height;
  const s=(hh-26)/(extent*2),X=x=>w/2+x*s,Y=y=>hh/2-y*s;
  c.fillStyle='#0c1719';c.fillRect(0,0,w,hh);
  c.strokeStyle='#263c3f';c.lineWidth=1;
  const d=extent>5?2:0.5;
  c.beginPath();
  for(let k=-Math.ceil(w/(2*s*d));k<=Math.ceil(w/(2*s*d));k++){c.moveTo(X(k*d),0);c.lineTo(X(k*d),hh);}
  for(let k=-Math.ceil(extent/d);k<=Math.ceil(extent/d);k++){c.moveTo(0,Y(k*d));c.lineTo(w,Y(k*d));}
  c.stroke();c.strokeStyle='#617372';c.beginPath();c.moveTo(X(0),0);c.lineTo(X(0),hh);c.moveTo(0,Y(0));c.lineTo(w,Y(0));c.stroke();
  if(ref)curve(c,ref,Math.ceil((Math.PI*2)/h),X,Y,'#829895',2,[7,6]);
  const val=paths[i][frame];curve(c,paths[i],frame,X,Y,colors[i],3);
  c.fillStyle=colors[i];c.beginPath();c.arc(X(val[0]),Y(val[1]),6,0,Math.PI*2);c.fill();
}
function chart(){
  const can=$('chart'),c=can.getContext('2d'),w=can.clientWidth,hh=can.clientHeight;
  const dpr=Math.min(2,window.devicePixelRatio||1), bw=Math.round(w*dpr),bh=Math.round(hh*dpr);
  if(can.width!==bw||can.height!==bh){can.width=bw;can.height=bh;}
  c.setTransform(dpr,0,0,dpr,0,0);
  const x0=w<500?66:95,y0=19,x1=w-14,y1=hh-24;
  const X=v=>x0+v/T*(x1-x0),Y=v=>y1-(v-lo)/(hi-lo)*(y1-y0);
  const fmt=v=>(Math.abs(v)<.005&&v!==0?v.toExponential(1):v.toFixed(2))+'%';
  c.fillStyle='#0c1719';c.fillRect(0,0,w,hh);c.font=(w<500?'11px':'15px')+' system-ui';c.lineWidth=1;
  const labs=[hi,0,lo].filter((v,i)=>i!==1||(Y(0)>y0+21&&Y(0)<y1-21));
  for(const v of labs){c.fillStyle='#c0d4d0';c.fillText(fmt(v),4,Y(v)+5);c.strokeStyle=v===0?'#778f8f':'#30494b';c.beginPath();c.moveTo(x0,Y(v));c.lineTo(x1,Y(v));c.stroke();}
  if(!labs.includes(0)){c.strokeStyle='#778f8f';c.beginPath();c.moveTo(x0,Y(0));c.lineTo(x1,Y(0));c.stroke();}
  for(let i=0;i<=4;i++){const t=T*i/4;c.fillStyle='#bcd2cf';c.textAlign=i===4?'right':'center';c.fillText(t+' s',X(t),hh-5);}
  c.textAlign='left';
  paths.forEach((a,i)=>{c.beginPath();c.strokeStyle=colors[i];c.lineWidth=3;c.setLineDash(i?[9,4]:[]);for(let j=0;j<=frame;j++){const x=X(j*h),y=Y(a[j][4]);if(j)c.lineTo(x,y);else c.moveTo(x,y);}c.stroke();});
  c.setLineDash([]);
}
function render(){
  $('scrub').value=frame;
  $('clock').textContent=(frame*h).toFixed(3).replace(/0$/,'')+' s / '+frame+' step';
  canvases.forEach(view);chart();
  paths.forEach((p,i)=>{
    const e=p[frame][4],p0=ref?.[frame],q=p[frame];
    const a=Math.abs(e)<.005&&e!==0?e.toExponential(2):e.toFixed(2);
    $('read'+i).textContent='ΔE '+(e>0?'+':'')+a+'%'+(p0?' ｜ 位置差 '+Math.hypot(q[0]-p0[0],q[1]-p0[1]).toFixed(3):'');
  });
}
$('step').onclick=()=>{playing(false);frame=Math.min(n,frame+1);render();};
$('end').onclick=()=>{playing(false);frame=n;render();};
$('reset').onclick=build;
$('scrub').oninput=()=>{playing(false);frame=Number($('scrub').value);render();};
['scene','dt','left','right'].forEach(k=>$(k).onchange=build);
$('play').onclick=()=>{if(run){playing(false);return;}if(frame===n){frame=0;render();}playing(true);};
document.addEventListener('visibilitychange',()=>{if(document.hidden)playing(false);});
function loop(now){
  if(run){if(last!==undefined)acc+=Math.min(now-last,100)*.003;last=now;const inc=Math.floor(acc/h);
    if(inc){acc-=inc*h;frame=Math.min(frame+inc,n);render();if(frame===n)playing(false);}}
  requestAnimationFrame(loop);
}
build();new ResizeObserver(render).observe($('chart'));requestAnimationFrame(loop);
