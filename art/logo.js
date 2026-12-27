// The logo: a coronal section at the anterior thalamus. Two lateral ventricles, the third ventricle
// between and below them, and on each side a pair of thalamic nuclei. The outer one is the anterior nucleus. The lead comes from the
// side, crosses the lateral ventricle and ends in the anterior nucleus. A schematic. Run: node art/logo.js
const fs=require('fs'),f=v=>+v.toFixed(2),MID=535;
function curve(P,closed,n=12){const m=P.length,O=[],g=i=>closed?P[(i+m)%m]:P[Math.max(0,Math.min(m-1,i))];for(let i=0;i<(closed?m:m-1);i++){const p=g(i-1),q=g(i),r=g(i+1),s=g(i+2);for(let k=0;k<n;k++){const t=k/n;O.push([0,1].map(j=>.5*(2*q[j]+(r[j]-p[j])*t+(2*p[j]-5*q[j]+4*r[j]-s[j])*t*t+(3*q[j]-p[j]-3*r[j]+s[j])*t*t*t)))}}if(!closed)O.push(P[m-1]);return O}
const path=(P,z='Z')=>'M'+P.map(p=>p.map(f).join(' ')).join('L')+z,mir=P=>P.map(([x,y])=>[2*MID-x,y]);
function taper(C,a,b){const L=[],R=[];C.forEach((p,i)=>{const q=C[Math.max(0,i-1)],r=C[Math.min(C.length-1,i+1)],d=Math.hypot(r[0]-q[0],r[1]-q[1])||1,w=(a+(b-a)*i/(C.length-1))/2,nx=-(r[1]-q[1])/d*w,ny=(r[0]-q[0])/d*w;L.push([p[0]+nx,p[1]+ny]);R.unshift([p[0]-nx,p[1]-ny])});return path([...L,...R])}
const LV=curve([[128,34],[164,34],[250,108],[352,172],[446,224],[514,310],[494,372],[410,386],[312,350],[252,272],[196,170],[130,78]],true,16);
const V3=curve([[535,512],[562,556],[584,625],[596,692],[572,752],[535,806],[498,752],[474,692],[486,625],[508,556]],true);
const ell=(cx,cy,rx,ry,p=2.5)=>Array.from({length:60},(_,i)=>{const a=i/60*2*Math.PI,c=Math.cos(a),s=Math.sin(a);return[cx+rx*Math.sign(c)*Math.abs(c)**(2/p),cy+ry*Math.sign(s)*Math.abs(s)**(2/p)]});
const ANT=ell(378,532,34,117),INN=ell(452,545,31,102,2.1);
const TIP=[378,548],TOP=[258,-60];
const arms=[[[[378,548],[350,520],[318,512],[284,488],[250,486]],11],[[[318,512],[296,520],[276,540]],6],[[[378,548],[346,566],[318,592],[282,598],[254,622]],11],[[[318,592],[308,618],[288,640]],6],
 [[[378,548],[410,524],[440,520],[462,492],[482,482]],10],[[[440,520],[462,524],[484,516]],5],[[[378,548],[408,572],[440,580],[464,606],[486,610]],10],[[[378,548],[372,594],[384,630],[370,672],[376,704]],10],[[[384,630],[402,650],[406,676]],5]];
const out=__dirname+'/../src/';
{const t=[0,2,4,6,7].map(i=>taper(curve(arms[i][0].slice(0,i<4?5:4)),40,18)).join('');
 const svg=c=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="85 -85 900 900" aria-hidden="true"><path fill="${c}" d="${path(LV)}${path(mir(LV))}${path(V3)}"/><path fill="${c}" opacity=".6" d="${path(mir(ANT))}${path(mir(INN))}${path(ANT)}${path(INN)}"/><path stroke="#ea3680" stroke-width="38" stroke-linecap="round" d="M${TOP}L${TIP}"/><path fill="#ea3680" d="${t}"/></svg>`;
 fs.writeFileSync(out+'logo.svg',svg('currentColor'));
 // browser tab: on its own dark tile so it shows on light and dark tabs; ventricles and lead only
 fs.writeFileSync(out+'icon.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1070 1070"><rect width="1070" height="1070" rx="210" fill="#24121c"/><g transform="translate(26 155) scale(.95)"><path fill="#fdf1f5" stroke="#fdf1f5" stroke-width="22" stroke-linejoin="round" d="${path(LV)}${path(mir(LV))}${path(V3)}"/><path stroke="#ea3680" stroke-width="84" stroke-linecap="round" d="M${TOP}L${TIP}"/><circle cx="${TIP[0]}" cy="${TIP[1]}" r="92" fill="#ea3680"/></g></svg>`)}
