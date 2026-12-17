export const methods = {
  explicit: 'Explicit Euler', symplectic: 'Symplectic Euler',
  verlet: 'Velocity Verlet', rk4: 'RK4'
};
export const scenes = {
  spring: { initial:[1.35,0,0,0.80], extent:2.5, label:'2Dばね', equation:'a = −r', goal:'基準軌道：解析解の楕円' },
  orbit: { initial:[1,0,0,1], extent:2.2, label:'円軌道', equation:'a = −r / |r|³', goal:'基準軌道：半径1の解析解' },
  ellipse: { initial:[1,0,0,0.78], extent:1.8, label:'楕円軌道', equation:'a = −r / |r|³', goal:'基準軌道なし。エネルギー差を比較' }
};
function accel(key,x,y){
  const r2=x*x+y*y;
  const k=key==='spring' ? -1 : -1/(r2*Math.sqrt(r2));
  return [k*x,k*y];
}
function derivative(key,q){
  const a=accel(key,q[0],q[1]);return [q[2],q[3],...a];
}
export function integrate(method,key,q,h){
  const [x,y,u,v]=q;
  if(method==='rk4'){
    const f=r=>derivative(key,r), add=(a,b,s)=>a.map((o,i)=>o+s*b[i]);
    const a=f(q),b=f(add(q,a,h/2)),c=f(add(q,b,h/2)),d=f(add(q,c,h));
    return q.map((z,i)=>z+h*(a[i]+2*b[i]+2*c[i]+d[i])/6);
  }
  const [ax,ay]=accel(key,x,y);
  if(method==='explicit')return [x+h*u,y+h*v,u+h*ax,v+h*ay];
  if(method==='symplectic'){
    const a=u+h*ax,b=v+h*ay;return [x+h*a,y+h*b,a,b];
  }
  if(method==='verlet'){
    const a=x+h*u+0.5*h*h*ax,b=y+h*v+0.5*h*h*ay;
    const [bx,by]=accel(key,a,b);
    return [a,b,u+0.5*h*(ax+bx),v+0.5*h*(ay+by)];
  }
  throw new RangeError('Unknown integration method.');
}
export function energy(key,q){
  const [x,y,u,v]=q, r=Math.hypot(x,y);
  return (u*u+v*v)/2+(key==='spring'?r*r/2:-1/r);
}
export function drift(key,q){
  const e0=energy(key,scenes[key].initial);
  return 100*(energy(key,q)-e0)/Math.abs(e0);
}
export function exact(key,t){
  if(key==='ellipse')return null;
  const [x,y,u,v]=scenes[key].initial,c=Math.cos(t),s=Math.sin(t);
  return [x*c+u*s,y*c+v*s,u*c-x*s,v*c-y*s];
}
export function experiment(method,key,h,n){
  let q=scenes[key].initial.slice();const samples=[[...q,0]];
  for(let i=0;i<n;i++){q=integrate(method,key,q,h);samples.push([...q,drift(key,q)]);}
  return samples;
}
