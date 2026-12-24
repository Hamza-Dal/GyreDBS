// a gyre that becomes a gyrus: a spiral, smooth in the middle, carried through a smooth area-preserving flow that folds it further out
const fs=require('fs');let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const modes=Array.from({length:26},()=>{const a=rnd()*2*Math.PI,k=2*Math.PI/(62+rnd()*40);return[k*Math.cos(a),k*Math.sin(a),rnd()*2*Math.PI,1/k]});
const vel=(x,y)=>{let u=0,v=0;for(const[kx,ky,ph,w]of modes){const c=Math.cos(kx*x+ky*y+ph)*w;u+=ky*c;v-=kx*c}return[u,v]};
const ss=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)},ramp=r=>ss((r-55)/110)*ss((300-r)/70);
const R=300,gap=12.5,lines=[0,1,2].map(j=>{const P=[],pitch=gap*3;for(let a=.5;;a+=3.4/Math.max(6,pitch*a/(2*Math.PI))){const r=6+pitch*a/(2*Math.PI);if(r>R)break;const b=a+j*2*Math.PI/3;let x=r*Math.cos(b),y=-r*Math.sin(b);for(let i=0;i<24;i++){const[u,v]=vel(x,y),q=1.55*ramp(Math.hypot(x,y))*.16;x+=u*q;y+=v*q}P.push([x,y])}return P}),pts=lines.flat();
const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),b=[Math.min(...xs)-6,Math.min(...ys)-6,Math.max(...xs)+6,Math.max(...ys)+6];
const d=lines.map((P,j)=>`<path stroke="${['#1f5c7a','#4f86a0','#86aec0'][j]}" d="M${P.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')}"/>`).join('');
fs.writeFileSync(__dirname+'/../src/folds.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b[0].toFixed(0)} ${b[1].toFixed(0)} ${(b[2]-b[0]).toFixed(0)} ${(b[3]-b[1]).toFixed(0)}" fill="none" stroke="#1f5c7a" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" role="img" aria-label="Three lines that start as a smooth spiral and fold like the surface of the brain">${d}</svg>`);console.log(pts.length,b,d.length);
