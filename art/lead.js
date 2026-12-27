// The home page drawing and the small logo: the thalamus as an oval, the Y of the internal medullary lamina, the anterior
// nucleus in its fork, and a lead whose tendril winds down and branches there. A schematic, not to scale. Run: node art/lead.js
const fs=require('fs'),f=v=>+v.toFixed(2);
// a smooth curve through points, drawn as a shape that tapers from width a to width b
function curve(P,n=14){const O=[];for(let i=0;i<P.length-1;i++){const p=P[Math.max(0,i-1)],q=P[i],r=P[i+1],s=P[Math.min(P.length-1,i+2)];for(let k=0;k<n;k++){const t=k/n;O.push([0,1].map(j=>.5*(2*q[j]+(r[j]-p[j])*t+(2*p[j]-5*q[j]+4*r[j]-s[j])*t*t+(3*q[j]-p[j]-3*r[j]+s[j])*t*t*t)))}}O.push(P[P.length-1]);return O}
function taper(C,a,b){const L=[],R=[];C.forEach((p,i)=>{const q=C[Math.max(0,i-1)],r=C[Math.min(C.length-1,i+1)],d=Math.hypot(r[0]-q[0],r[1]-q[1])||1,w=(a+(b-a)*i/(C.length-1))/2,nx=-(r[1]-q[1])/d*w,ny=(r[0]-q[0])/d*w;L.push([p[0]+nx,p[1]+ny]);R.unshift([p[0]-nx,p[1]-ny])});return'M'+[...L,...R].map(p=>p.map(f).join(' ')).join('L')+'Z'}
const OVAL='M48 192C48 154 98 130 166 130C230 130 274 158 274 196C274 236 226 260 164 260C98 260 48 232 48 192Z';
const LAMINA='M60 141C88 155 118 190 172 194L290 194L290 202L174 202C130 204 100 226 78 260L62 254C94 232 114 214 114 197C114 180 86 162 50 149Z';
const ANT='M40 120L54 154C86 164 112 180 112 197C112 214 92 232 62 254L30 260Z';
const TIP=[93,194],TOP=[178,14],at=k=>[TIP[0]+(TOP[0]-TIP[0])*k,TIP[1]+(TOP[1]-TIP[1])*k];
// the tendril round the lead: k from 1 (top) to 0 (tip); front turns pass over the lead, back turns under it
const len=Math.hypot(TOP[0]-TIP[0],TOP[1]-TIP[1]),nx=(TIP[1]-TOP[1])/len,ny=-(TIP[0]-TOP[0])/len,T=3.5;
const wind=amp=>{const front=[],back=[];for(let i=0;i<2*T;i++){const S=[];for(let j=-1;j<=17;j++){const u=(i+j/16)/(2*T),k=.97-.93*u,[x,y]=at(k),o=Math.cos(u*T*2*Math.PI)*amp*Math.min(1,.15+u*5)*(1-u*u*.75);S.push([x+nx*o,y+ny*o])}(i%2?back:front).push([S,.8+2.4*i/(2*T),.8+2.4*(i+1)/(2*T)])}return{front,back}};
const spread=[[[[93,194],[104,186],[118,176],[138,170],[160,172],[180,166],[203,168]],3.4],[[[138,170],[150,161],[166,157]],1.8],[[[180,166],[194,157],[210,155]],1.4],
 [[[93,194],[107,202],[124,214],[146,226],[170,226],[192,233]],3.2],[[[124,214],[130,228],[142,240]],1.8],[[[170,226],[184,220],[200,221]],1.4],
 [[[93,194],[84,186],[78,176],[82,166]],2.6],[[[93,194],[82,200],[70,198],[62,190]],2.6],[[[93,194],[90,208],[80,218],[78,230]],2.4]];
const out=__dirname+'/../src/';
{const w=wind(7.5),d=S=>S.map(([s,a,b])=>taper(s,a,b)).join(''),t=spread.map(([p,a])=>taper(curve(p),a,.5)).join('');
 fs.writeFileSync(out+'lead.svg',`<svg viewBox="34 6 254 266" role="img" aria-label="A lead entering the anterior nucleus of the thalamus, with a tendril that winds around it and branches"><defs><clipPath id="in"><path d="${OVAL}"/></clipPath><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b3146"/><stop offset="1" stop-color="#3a1e2c"/></linearGradient><filter id="b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter></defs>
<path fill="url(#g)" d="${OVAL}"/><g clip-path="url(#in)"><path fill="#ea3680" opacity=".2" d="${ANT}"/><path fill="#a4627f" d="${LAMINA}"/></g><path fill="none" stroke="#f3dee7" stroke-width="2.6" d="${OVAL}"/>
<path fill="#ea3680" opacity=".55" filter="url(#b)" d="${t}"/><path fill="#b02a63" d="${d(w.back)}"/><path stroke="#fdf1f5" stroke-width="3" stroke-linecap="round" d="M${TOP}L${TIP}"/><path fill="#ff4f95" d="${d(w.front)}${t}"/></svg>`)}
{// the logo: the same drawing with only what survives at 34 px
 const Y='M72 156C98 170 118 196 170 198H270M78 240C104 226 120 200 170 198';
 const t=[[[[93,194],[116,176],[150,166],[190,166],[222,158]],15],[[[93,194],[116,212],[150,232],[196,232]],15],[[[93,194],[80,206],[74,226]],13]].map(([p,a])=>taper(curve(p),a,5)).join('');
 const svg=c=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="27 7 268 268" aria-hidden="true"><path fill="none" stroke="${c}" stroke-width="9" opacity=".45" d="${Y}"/><path fill="none" stroke="${c}" stroke-width="13" d="${OVAL}"/><path stroke="${c}" stroke-width="12" stroke-linecap="round" d="M${TOP}L${TIP}"/><path fill="#ea3680" d="${t}"/></svg>`;
 fs.writeFileSync(out+'logo.svg',svg('currentColor'));fs.writeFileSync(out+'icon.svg',svg('#8a4e6d'))}
