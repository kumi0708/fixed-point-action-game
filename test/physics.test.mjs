import test from 'node:test';
import assert from 'node:assert/strict';
import {methods,scenes,exact,integrate,experiment,energy} from '../docs/physics.mjs';
const err=(m,k,h,T)=>{const q=experiment(m,k,h,Math.round(T/h)).at(-1),e=exact(k,T);return Math.hypot(q[0]-e[0],q[1]-e[1]);};
test('explicit advances position with old velocity, symplectic uses new',()=>{
  const q=[1,0,0,1];
  assert.deepEqual(integrate('explicit','spring',q,.25),[1,.25,-.25,1]);
  assert.deepEqual(integrate('symplectic','spring',q,.25),[.9375,.25,-.25,1]);
  assert.deepEqual(q,[1,0,0,1]);
});
test('explicit spring energy grows by 1+h² every tick',()=>{
  const start=scenes.spring.initial, q=experiment('explicit','spring',.1,180).at(-1);
  assert.ok(Math.abs(energy('spring',q)/energy('spring',start)-1.01**180)<1e-10);
  assert.ok(Math.abs(q[4]-499.5801975)<1e-5);
});
test('reference solutions conserve energy',()=>{
  for(const k of ['spring','orbit']){
    assert.ok(Math.abs(energy(k,exact(k,9.51))-energy(k,scenes[k].initial))<1e-12);
  }
  assert.equal(exact('ellipse',18),null);
});
test('halving the step improves Verlet and RK4 at their expected rate for the spring',()=>{
  const vv=err('verlet','spring',.1,8)/err('verlet','spring',.05,8);
  const rk=err('rk4','spring',.1,8)/err('rk4','spring',.05,8);
  assert.ok(vv>3.9&&vv<4.1);assert.ok(rk>15.4&&rk<16.6);
});
test('all selectable configurations are finite through eighteen seconds',()=>{
  for(const m of Object.keys(methods))for(const k of Object.keys(scenes))for(const h of [.1,.05,.025,.0125]){
    const rows=experiment(m,k,h,Math.round(18/h));
    assert.ok(rows.every(q=>q.every(Number.isFinite)));
  }
});
