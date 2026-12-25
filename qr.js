// Small self-contained QR code maker (byte mode, medium error correction, versions 1-10).
function qrSvg(text){
  const EC=[0,10,16,26,18,24,16,18,22,22,26],NB=[0,1,1,1,2,2,4,4,4,5,5];
  const data=[...new TextEncoder().encode(text)];
  const raw=v=>{let r=(16*v+128)*v+64;if(v>1){const a=Math.floor(v/7)+2;r-=(25*a-10)*a-55;if(v>6)r-=36}return r};
  let v=1,cap;
  for(;;v++){if(v>10)return "";cap=Math.floor(raw(v)/8)-EC[v]*NB[v];if(4+(v<10?8:16)+data.length*8<=cap*8)break}
  const bits=[],put=(n,l)=>{for(let i=l-1;i>=0;i--)bits.push(n>>>i&1)};
  put(4,4);put(data.length,v<10?8:16);data.forEach(b=>put(b,8));
  put(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);
  const cw=[];for(let i=0;i<bits.length;i+=8)cw.push(parseInt(bits.slice(i,i+8).join(""),2));
  for(let p=0xEC;cw.length<cap;p^=0xEC^0x11)cw.push(p);
  // Reed-Solomon
  const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=z<<1^(z>>>7)*0x11D;z^=(y>>>i&1)*x}return z};
  const deg=EC[v],gen=Array(deg).fill(0);gen[deg-1]=1;let root=1;
  for(let i=0;i<deg;i++){for(let j=0;j<deg;j++){gen[j]=mul(gen[j],root);if(j+1<deg)gen[j]^=gen[j+1]}root=mul(root,2)}
  const total=Math.floor(raw(v)/8),nb=NB[v],short=nb-total%nb,slen=Math.floor(total/nb),blocks=[];
  for(let i=0,k=0;i<nb;i++){
    const d=cw.slice(k,k+=slen-deg+(i<short?0:1)),e=Array(deg).fill(0);
    d.forEach(b=>{const f=b^e.shift();e.push(0);gen.forEach((g,j)=>e[j]^=mul(g,f))});
    blocks.push([d,e]);
  }
  const out=[];
  for(let i=0;i<=slen-deg;i++)blocks.forEach(b=>{if(i<b[0].length)out.push(b[0][i])});
  for(let i=0;i<deg;i++)blocks.forEach(b=>out.push(b[1][i]));
  // Modules
  const n=17+4*v,m=[...Array(n)].map(()=>Array(n).fill(0)),fn=[...Array(n)].map(()=>Array(n).fill(false));
  const set=(x,y,c)=>{if(x>=0&&y>=0&&x<n&&y<n){m[y][x]=c?1:0;fn[y][x]=true}};
  for(let i=0;i<n;i++){set(6,i,i%2==0);set(i,6,i%2==0)}
  [[3,3],[n-4,3],[3,n-4]].forEach(([cx,cy])=>{for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){const d=Math.max(Math.abs(x),Math.abs(y));set(cx+x,cy+y,d!=2&&d!=4)}});
  if(v>1){const a=Math.floor(v/7)+2,step=Math.ceil((v*4+4)/(a*2-2))*2,pos=[6];
    for(let p=n-7;pos.length<a;p-=step)pos.splice(1,0,p);
    pos.forEach((y,i)=>pos.forEach((x,j)=>{if((!i&&!j)||(!i&&j==a-1)||(i==a-1&&!j))return;for(let q=-2;q<=2;q++)for(let r=-2;r<=2;r++)set(x+r,y+q,Math.max(Math.abs(r),Math.abs(q))!=1)}))}
  const fmt=mask=>{let r=mask;for(let i=0;i<10;i++)r=r<<1^(r>>>9)*0x537;const b=(mask<<10|r)^0x5412,g=i=>b>>>i&1;
    for(let i=0;i<=5;i++)set(8,i,g(i));set(8,7,g(6));set(8,8,g(7));set(7,8,g(8));
    for(let i=9;i<15;i++)set(14-i,8,g(i));for(let i=0;i<8;i++)set(n-1-i,8,g(i));for(let i=8;i<15;i++)set(8,n-15+i,g(i));set(8,n-8,1)};
  fmt(0);
  if(v>=7){let r=v;for(let i=0;i<12;i++)r=r<<1^(r>>>11)*0x1F25;const b=v<<12|r;for(let i=0;i<18;i++){const a=n-11+i%3,c=Math.floor(i/3);set(a,c,b>>>i&1);set(c,a,b>>>i&1)}}
  let k=0;
  for(let r=n-1;r>=1;r-=2){if(r==6)r=5;for(let t=0;t<n;t++)for(let j=0;j<2;j++){const x=r-j,up=!((r+1)&2),y=up?n-1-t:t;if(!fn[y][x]&&k<out.length*8){m[y][x]=out[k>>>3]>>>(7-(k&7))&1;k++}}}
  const M=[(x,y)=>(x+y)%2,(x,y)=>y%2,(x,y)=>x%3,(x,y)=>(x+y)%3,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2];
  const flip=f=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!fn[y][x]&&f(x,y)==0)m[y][x]^=1};
  const score=()=>{let s=0,dark=0;for(let a=0;a<n;a++)for(const g of [i=>m[a][i],i=>m[i][a]]){let run=1;for(let i=1;i<n;i++){if(g(i)==g(i-1)){run++;if(run==5)s+=3;else if(run>5)s++}else run=1}}
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){dark+=m[y][x];if(x<n-1&&y<n-1&&m[y][x]+m[y][x+1]+m[y+1][x]+m[y+1][x+1]in{0:1,4:1})s+=3}
    return s+Math.floor(Math.abs(dark*20-n*n*10)/(n*n))*10};
  let best=0,bs=1e9;M.forEach((f,i)=>{fmt(i);flip(f);const s=score();if(s<bs){bs=s;best=i}flip(f)});fmt(best);flip(M[best]);
  let d="";for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(m[y][x])d+=`M${x+3} ${y+3}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n+6} ${n+6}" role="img" aria-label="QR code for checking in" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n+6}v${n+6}H0z"/><path fill="#242D3E" d="${d}"/></svg>`;
}
