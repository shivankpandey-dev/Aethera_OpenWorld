import {H,G,RIV} from '../world.js';
let n=0,w=0,s=0,mn=1e9,mx=-1e9,bad=0;
for(let x=-3000;x<=3000;x+=20)for(let z=-3000;z<=3000;z+=20){const h=H(x,z);n++;if(h<0)w++;if(h>85)s++;mn=Math.min(mn,h);mx=Math.max(mx,h);if(!isFinite(h))bad++}
console.log(`samples=${n} min=${mn.toFixed(1)} max=${mx.toFixed(1)} water=${(100*w/n).toFixed(1)}% snow=${(100*s/n).toFixed(1)}% nonfinite=${bad}`);
const ok=[['village plateau H(0,0)==5',Math.abs(H(0,0)-5)<1e-6],['spawn on land',G(0,60)>0],['bridge walkable',G(RIV(0),0)>=1.5],
 ['river carved at z=-500..500',[-500,-250,100,250,500].every(z=>H(RIV(z),z)<0)],['no NaN',bad==0]];
ok.forEach(([t,v])=>console.log((v?'PASS ':'FAIL ')+t));process.exit(ok.every(a=>a[1])?0:1)
