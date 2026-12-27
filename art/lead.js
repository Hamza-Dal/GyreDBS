// The home page drawing and the small logo: a thin lead in the anterior nucleus of the thalamus, with birds circling the lead.
// The thalamus is a plain oval. A schematic, not to scale. Run: node art/lead.js
const fs=require('fs'),f=v=>+v.toFixed(2);
const rng=s=>()=>{s=(s*16807)%2147483647;return s/2147483647};
function bird(x,y,z,ang,flap){const lift=.34+.4*flap,ca=Math.cos(ang),sa=Math.sin(ang),t=(p,q)=>f(x+z*(p*-sa+q*ca))+' '+f(y+z*(p*ca+q*sa));return`M${t(-1,-lift)}Q${t(-.5,.12)} ${t(0,.3)}Q${t(.5,.12)} ${t(1,-lift)}Q${t(.42,-.22)} ${t(0,-.12)}Q${t(-.42,-.22)} ${t(-1,-lift)}Z`}
// birds on a helix that widens as it climbs; depth decides size and whether they pass behind the lead
function helix({y0,y1,r0,r1,turns,n,seed,z}){const r=rng(seed),P=[];for(let i=0;i<n;i++){const k=(i+r()*.8)/n,g=()=>(r()+r()+r()-1.5)*.5,th=k*turns*2*Math.PI+g()*.32,R=(r0+(r1-r0)*Math.pow(k,1.2))*(1+g()*.34),y=y0+(y1-y0)*k+Math.cos(th)*R*.24+g()*(8+30*k),depth=Math.cos(th);
  P.push({d:bird(R*Math.sin(th),y,z*(.8+.3*depth)*(.75+.45*k),Math.atan2(-Math.sin(th)*.24,Math.cos(th)),r()),front:depth>0})}return P}
const out=__dirname+'/../src/';
{const H=helix({y0:-112,y1:-372,r0:30,r1:150,turns:2.7,n:430,seed:19,z:4.6}),b=q=>H.filter(q).map(p=>p.d).join('');
 const contacts=[0,1,2,3].map(i=>`<rect x="-4" y="${-16-i*17}" width="8" height="10" rx="1"/>`).join('');
 fs.writeFileSync(out+'lead.svg',`<svg viewBox="0 0 560 500" role="img" aria-label="A lead entering the anterior nucleus of the thalamus, with birds circling it"><defs><linearGradient id="up" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".35" stop-color="#fff"/></linearGradient><linearGradient id="oval" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a4e6d"/><stop offset="1" stop-color="#5c3047"/></linearGradient><mask id="fade" maskUnits="userSpaceOnUse" x="-260" y="-420" width="520" height="440"><rect x="-260" y="-420" width="520" height="440" fill="url(#up)"/></mask></defs>
<ellipse cx="282" cy="366" rx="206" ry="118" fill="url(#oval)" transform="rotate(10 282 366)"/><ellipse cx="184" cy="330" rx="62" ry="44" fill="#ea3680" transform="rotate(-14 184 330)"/>
<g transform="translate(178 346) rotate(24)"><g mask="url(#fade)"><path fill="#fdf1f5" opacity=".32" d="${b(p=>!p.front)}"/><path fill="#f3dee7" d="M-2.5 -420V-4a2.5 2.5 0 0 0 5 0V-420Z"/></g><g fill="#fdf1f5" stroke="#24121c">${contacts}</g><g mask="url(#fade)"><path fill="#fdf1f5" opacity=".72" d="${b(p=>p.front)}"/></g></g></svg>`)}
{const S=[[11.5,13.2,2.3,1.75],[17,8.6,2.7,1.9],[34.5,16.6,2.7,1.4],[39.5,11.2,3.1,1.3]].map(q=>bird(...q,.7)).join('');
 const mark=c=>`<ellipse cx="24" cy="30" rx="19.5" ry="11.5" fill="${c}" transform="rotate(8 24 30)"/><ellipse cx="15.8" cy="27.2" rx="6.6" ry="4.9" fill="#ea3680" transform="rotate(-12 15.8 27.2)"/><path stroke="#fff" stroke-width="1.3" stroke-linecap="round" d="M15.4 28.4L19.3 20.4"/><path stroke="${c}" stroke-width="1.3" stroke-linecap="round" d="M19.3 20.4L27.4 3.8"/><path fill="${c}" d="${S}"/>`;
 const svg=c=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="2 2 44 44" aria-hidden="true">${mark(c)}</svg>`;
 fs.writeFileSync(out+'logo.svg',svg('currentColor'));fs.writeFileSync(out+'icon.svg',svg('#8a4e6d'))}
