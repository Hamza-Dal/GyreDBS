// a murmuration whose density traces a spiral. Birds are placed by variable-spacing sampling, so nothing is a drawn line.
const fs=require('fs');
const rng=s=>()=>{s=(s*16807)%2147483647;return s/2147483647};
const TILT=-.42,SQ=.8,c=Math.cos(TILT),s=Math.sin(TILT);
// spiral r = a + b*theta, theta from 0 to T; returns [distance to arm / pitch, progress, tangent angle] in the tilted plane
function field(x,y,{a,b,T,phase}){const u=c*x+s*y,v=(-s*x+c*y)/SQ,r=Math.hypot(u,v);let th=Math.atan2(-v,u)-phase;th=((th%(2*Math.PI))+2*Math.PI)%(2*Math.PI);let best=[9,0];for(let k=0;k<5;k++){const t=th+k*2*Math.PI;if(t>T+.9)break;const over=Math.max(0,t-T),d=Math.abs(r-(a+b*t))/(b*2*Math.PI)+over*.35;if(d<best[0])best=[d,Math.min(1,t/T)]}const ang=th+phase+Math.PI/2,tx=Math.cos(ang),ty=-Math.sin(ang)*SQ;return[...best,Math.atan2(s*tx+c*ty,c*tx-s*ty),r]}
function flock({R,a,b,T,phase,near,far,width,seed,tries,base=.3}){const rand=rng(seed),P=[],cell=far,G=new Map(),key=(i,j)=>i*1e4+j;
 for(let n=0;n<tries;n++){const x=(rand()*2-1)*R*1.12,y=(rand()*2-1)*R*1.12,[d,g,ang,r]=field(x,y,{a,b,T,phase});const swell=.55+.75*Math.sin(Math.PI*Math.min(1,.12+g*.8)),core=Math.exp(-Math.pow(d/(width*swell),2)),th=Math.atan2(-y,x),edge=(a+b*T)*(.93+.10*Math.sin(2*th+.6)+.06*Math.sin(3*th+2.1)),env=1/(1+Math.exp((r-edge)/(b*.75))),I=Math.min(1,(base*env*(.75+.25*Math.sin(x*.013+y*.009))+core*(1-base)*(.25+.75*env)));if(I<.05||(I<.14&&rand()>.3))continue;
  const gap=near+(far-near)*Math.pow(1-I,1.3),i=Math.floor(x/cell),j=Math.floor(y/cell);let ok=true;for(let p=-1;p<=1&&ok;p++)for(let q=-1;q<=1&&ok;q++)for(const o of G.get(key(i+p,j+q))||[])if(Math.hypot(o.x-x,o.y-y)<Math.min(gap,(gap+o.gap)/2)){ok=false;break}
  if(!ok)continue;const o={x,y,gap,I,g,ang:ang+(rand()-.5)*.7,flap:rand()};P.push(o);if(!G.has(key(i,j)))G.set(key(i,j),[]);G.get(key(i,j)).push(o)}return P}
const F=v=>v.toFixed(2);
// a gull seen from afar: span across the direction of flight
function bird(x,y,z,ang,flap,body=1){const lift=.34+.4*flap,ca=Math.cos(ang),sa=Math.sin(ang),t=(p,q)=>F(x+z*(p*-sa+q*ca))+' '+F(y+z*(p*ca+q*sa));return`M${t(-1,-lift)}Q${t(-.5,.12*body)} ${t(0,.3*body)}Q${t(.5,.12*body)} ${t(1,-lift)}Q${t(.42,-.22)} ${t(0,-.12)}Q${t(-.42,-.22)} ${t(-1,-lift)}Z`}
module.exports={flock,bird};
if(require.main===module){
 const big=flock({R:330,a:26,b:19.5,T:4.9*Math.PI,phase:2.5,near:8.4,far:19,width:.25,seed:7,tries:220000,base:.3});
 const tone=[[],[],[]];for(const o of big){const z=2.2+3.3*o.I;tone[o.I>.58?2:o.I>.3?1:0].push(bird(o.x,o.y,z,o.ang,o.flap))}
 const xs=big.map(o=>o.x),ys=big.map(o=>o.y),m=10,x0=Math.min(...xs)-m,y0=Math.min(...ys)-m;
 fs.writeFileSync(__dirname+'/../src/murmuration.svg',`<svg viewBox="${x0.toFixed(0)} ${y0.toFixed(0)} ${(Math.max(...xs)-x0+m).toFixed(0)} ${(Math.max(...ys)-y0+m).toFixed(0)}" role="img" aria-label="A flock of birds whose density forms a loose spiral">${tone.map((t,i)=>`<path fill="${['#a9c4d0','#6b9ab0','#17475f'][i]}" d="${t.join('')}"/>`).join('')}</svg>`);
 // the small mark: the same flock, few enough birds to read at 34 px
 const small=n=>{const T=2.75*Math.PI,a=3,b=1.86,ph=2.2,P=[],rand=rng(n);let t=.1;while(t<T){const g=t/T,r=a+b*t,z=2+1.75*Math.sin(Math.PI*Math.min(1,.16+g*.74)),an=t+ph,u=r*Math.cos(an),v=-r*Math.sin(an)*.9;P.push([24+u,24+v,z,Math.atan2(-Math.cos(an)*.9,-Math.sin(an)),.3+rand()*.3,1.9]);t+=(1.5+z*1.02)/r}return P};
 const d=small(5).map(q=>bird(...q)).join('');fs.writeFileSync(__dirname+'/../src/logo.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="2 2 44 44" fill="#17475f" aria-hidden="true"><path d="${d}"/></svg>`);
 console.log(big.length,small(5).length,fs.statSync(__dirname+'/../src/murmuration.svg').size)}
