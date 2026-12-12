// Pure world generator (no DOM/GL) - shared by the game and the headless test.
export const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), sm=t=>t*t*(3-2*t), lerp=(a,b,t)=>a+(b-a)*t;
export const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
export function vn(x,y){const i=Math.floor(x),j=Math.floor(y),u=sm(x-i),v=sm(y-j);
  return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)}
export function fbm(x,y){let a=.5,s=0;for(let i=0;i<5;i++){s+=a*vn(x,y);x*=2.03;y*=2.03;a*=.5}return s}
export const RIV=z=>230+Math.sin(z*.004)*140+Math.sin(z*.011)*35;          // river centre line
export function H(x,z){                                                       // terrain height (water level = 0)
  let h=(fbm(x*.0016+9,z*.0016+3)-.36)*120;                                   // hills + lakes
  const m=Math.max(0,fbm(x*.0006,z*.0006+50)-.52)*2.2; h+=m*m*320;           // mountain ranges
  const d=Math.abs(x-RIV(z)); h=lerp(h,-3,1-sm(cl((d-10)/55)));              // river valley
  return lerp(5,h,sm(cl((Math.hypot(x,z)-40)/70)));                           // flat village plateau at origin
}
export const G=(x,z)=>{const h=H(x,z);return(Math.abs(z)<2.6&&Math.abs(x-RIV(0))<22)?Math.max(h,1.5):h}; // ground incl. bridge
