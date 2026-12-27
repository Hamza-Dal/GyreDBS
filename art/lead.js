// The home page drawing and the small logo: a coronal section at the anterior thalamus. Two lateral ventricles, the third ventricle
// between and below them, and on each side a pair of thalamic nuclei. The outer one is the anterior nucleus. The lead comes from the
// side, crosses the lateral ventricle and ends in the anterior nucleus. A schematic. Run: node art/lead.js
const fs=require('fs'),f=v=>+v.toFixed(2),MID=535;
function curve(P,closed,n=12){const m=P.length,O=[],g=i=>closed?P[(i+m)%m]:P[Math.max(0,Math.min(m-1,i))];for(let i=0;i<(closed?m:m-1);i++){const p=g(i-1),q=g(i),r=g(i+1),s=g(i+2);for(let k=0;k<n;k++){const t=k/n;O.push([0,1].map(j=>.5*(2*q[j]+(r[j]-p[j])*t+(2*p[j]-5*q[j]+4*r[j]-s[j])*t*t+(3*q[j]-p[j]-3*r[j]+s[j])*t*t*t)))}}if(!closed)O.push(P[m-1]);return O}
const path=(P,z='Z')=>'M'+P.map(p=>p.map(f).join(' ')).join('L')+z,mir=P=>P.map(([x,y])=>[2*MID-x,y]);
function taper(C,a,b){const L=[],R=[];C.forEach((p,i)=>{const q=C[Math.max(0,i-1)],r=C[Math.min(C.length-1,i+1)],d=Math.hypot(r[0]-q[0],r[1]-q[1])||1,w=(a+(b-a)*i/(C.length-1))/2,nx=-(r[1]-q[1])/d*w,ny=(r[0]-q[0])/d*w;L.push([p[0]+nx,p[1]+ny]);R.unshift([p[0]-nx,p[1]-ny])});return path([...L,...R])}
const LV=curve([[128,34],[164,34],[250,108],[352,172],[446,224],[514,310],[494,372],[410,386],[312,350],[252,272],[196,170],[130,78]],true,16);
const V3=curve([[535,512],[562,556],[584,625],[596,692],[572,752],[535,806],[498,752],[474,692],[486,625],[508,556]],true);
const ell=(cx,cy,rx,ry,p=2.5)=>Array.from({length:60},(_,i)=>{const a=i/60*2*Math.PI,c=Math.cos(a),s=Math.sin(a);return[cx+rx*Math.sign(c)*Math.abs(c)**(2/p),cy+ry*Math.sign(s)*Math.abs(s)**(2/p)]});
const ANT=ell(378,532,34,117),INN=ell(452,545,31,102,2.1);
const TIP=[378,548],TOP=[258,-60],at=k=>[TIP[0]+(TOP[0]-TIP[0])*k,TIP[1]+(TOP[1]-TIP[1])*k],len=Math.hypot(TOP[0]-TIP[0],TOP[1]-TIP[1]),nx=(TIP[1]-TOP[1])/len,ny=-(TIP[0]-TOP[0])/len;
function wind(amp,T){const front=[],back=[];for(let i=0;i<2*T;i++){const S=[];for(let j=-1;j<=17;j++){const u=(i+j/16)/(2*T),k=.98-.95*u,[x,y]=at(k),o=Math.cos(u*T*2*Math.PI)*amp*Math.min(1,.15+u*5)*(1-u*u*.7);S.push([x+nx*o,y+ny*o])}(i%2?back:front).push([S,3+7*i/(2*T),3+7*(i+1)/(2*T)])}return{front,back}}
const arms=[[[[378,548],[350,520],[318,512],[284,488],[250,486]],11],[[[318,512],[296,520],[276,540]],6],[[[378,548],[346,566],[318,592],[282,598],[254,622]],11],[[[318,592],[308,618],[288,640]],6],
 [[[378,548],[410,524],[440,520],[462,492],[482,482]],10],[[[440,520],[462,524],[484,516]],5],[[[378,548],[408,572],[440,580],[464,606],[486,610]],10],[[[378,548],[372,594],[384,630],[370,672],[376,704]],10],[[[384,630],[402,650],[406,676]],5]];
const out=__dirname+'/../src/';
{const w=wind(17,3.5),d=S=>S.map(([s,a,b])=>taper(s,a,b)).join(''),t=arms.map(([p,a])=>taper(curve(p),a,1.6)).join(''),pair=(P,a)=>`<path ${a} d="${path(P)}${path(mir(P))}"/>`;
 fs.writeFileSync(out+'lead.svg',`<svg viewBox="100 -80 870 906" role="img" aria-label="A front view through the thalamus: two lateral ventricles, the third ventricle between them, a pair of nuclei on each side, and a lead ending in the anterior nucleus on one side"><defs><linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a86a89"/><stop offset="1" stop-color="#8a4e6d"/></linearGradient><filter id="b" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="13"/></filter></defs>
${pair(LV,'fill="url(#v)"')}<path fill="#a86a89" d="${path(V3)}"/>${pair(INN,'fill="#c792ab"')}${pair(ANT,'fill="#f7dde8"')}
<path fill="#ea3680" opacity=".6" filter="url(#b)" d="${t}"/><path fill="#b02a63" d="${d(w.back)}"/><path stroke="#fdf1f5" stroke-width="10" stroke-linecap="round" d="M${TOP}L${TIP}"/><path fill="#ea3680" d="${d(w.front)}${t}"/></svg>`)}
{const t=[0,2,4,6,7].map(i=>taper(curve(arms[i][0].slice(0,i<4?5:4)),40,18)).join('');
 const svg=c=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="85 -85 900 900" aria-hidden="true"><path fill="${c}" d="${path(LV)}${path(mir(LV))}${path(V3)}"/><path fill="${c}" opacity=".6" d="${path(mir(ANT))}${path(mir(INN))}${path(ANT)}${path(INN)}"/><path stroke="#ea3680" stroke-width="38" stroke-linecap="round" d="M${TOP}L${TIP}"/><path fill="#ea3680" d="${t}"/></svg>`;
 fs.writeFileSync(out+'logo.svg',svg('currentColor'));fs.writeFileSync(out+'icon.svg',svg('#8a4e6d'))}
