// ---- a small QR code maker (byte mode, medium error correction, versions 1-6), drawn as SVG.
// Used for the room code so a phone can scan the invite link. ----
const QR_EC=[0,10,16,26,18,24,16],QR_BL=[0,1,1,1,2,2,4],QR_AL=[0,0,18,22,26,30,34];
function qrMul(x,y){let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z&255}
function qrDiv(n){const r=new Array(n).fill(0);r[n-1]=1;let root=1;for(let i=0;i<n;i++){for(let j=0;j<n;j++){r[j]=qrMul(r[j],root);if(j+1<n)r[j]^=r[j+1]}root=qrMul(root,2)}return r}
function qrRem(data,div){const r=new Array(div.length).fill(0);for(const b of data){const f=b^r.shift();r.push(0);for(let i=0;i<r.length;i++)r[i]^=qrMul(div[i],f)}return r}
function qrRaw(v){let r=(16*v+128)*v+64;if(v>=2){const n=Math.floor(v/7)+2;r-=(25*n-10)*n-55}return r>>3}
function qrMake(text){const bytes=[...new TextEncoder().encode(text)];let v=1;
  for(;v<=6;v++){if(4+8+bytes.length*8<=(qrRaw(v)-QR_EC[v]*QR_BL[v])*8)break}if(v>6)return null;
  const cap=qrRaw(v)-QR_EC[v]*QR_BL[v];const bits=[];const put=(x,n)=>{for(let i=n-1;i>=0;i--)bits.push((x>>>i)&1)};
  put(4,4);put(bytes.length,8);bytes.forEach(b=>put(b,8));put(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);
  const data=[];for(let i=0;i<bits.length;i+=8){let b=0;for(let j=0;j<8;j++)b=b<<1|bits[i+j];data.push(b)}for(let p=0xEC;data.length<cap;p^=0xEC^0x11)data.push(p);
  /* split into blocks, add error correction, interleave */
  const nb=QR_BL[v],ec=QR_EC[v],raw=qrRaw(v),nShort=nb-raw%nb,sLen=Math.floor(raw/nb),div=qrDiv(ec);const blocks=[];
  for(let i=0,k=0;i<nb;i++){const dl=sLen-ec+(i<nShort?0:1);const d=data.slice(k,k+dl);k+=dl;const e=qrRem(d,div);if(i<nShort)d.push(0);blocks.push(d.concat(e))}
  const cw=[];for(let i=0;i<blocks[0].length;i++)blocks.forEach((b,j)=>{if(i!==sLen-ec||j>=nShort)cw.push(b[i])});
  const N=17+4*v,M=[...Array(N)].map(()=>new Array(N).fill(0)),F=[...Array(N)].map(()=>new Array(N).fill(false));
  const set=(x,y,d)=>{M[y][x]=d?1:0;F[y][x]=true};
  for(let i=0;i<N;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
  for(const [cx,cy] of [[3,3],[N-4,3],[3,N-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const x=cx+dx,y=cy+dy;if(x>=0&&y>=0&&x<N&&y<N){const d=Math.max(Math.abs(dx),Math.abs(dy));set(x,y,d!==2&&d!==4)}}
  if(v>=2){const a=QR_AL[v];for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(a+dx,a+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}
  /* format bits: medium error correction, mask 0 */
  const fb=0x5412,fbit=i=>(fb>>>i)&1;
  for(let i=0;i<=5;i++)set(8,i,fbit(i));set(8,7,fbit(6));set(8,8,fbit(7));set(7,8,fbit(8));for(let i=9;i<15;i++)set(14-i,8,fbit(i));
  for(let i=0;i<8;i++)set(N-1-i,8,fbit(i));for(let i=8;i<15;i++)set(8,N-15+i,fbit(i));set(8,N-8,true);
  let i=0;for(let r=N-1;r>=1;r-=2){if(r===6)r=5;for(let vt=0;vt<N;vt++)for(let j=0;j<2;j++){const x=r-j,up=((r+1)&2)===0,y=up?N-1-vt:vt;
    if(!F[y][x]&&i<cw.length*8){M[y][x]=(cw[i>>>3]>>>(7-(i&7)))&1;i++}}}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!F[y][x]&&(x+y)%2===0)M[y][x]^=1;
  return M}
function qrSVG(text,px){const M=qrMake(text);if(!M)return '';const N=M.length,q=4,S=N+q*2;let d='';
  for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(M[y][x])d+=`M${x+q} ${y+q}h1v1h-1z`;
  return `<svg class="qr" viewBox="0 0 ${S} ${S}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img" aria-label="QR code for the invite link"><rect width="${S}" height="${S}" fill="#fff"/><path d="${d}" fill="#111"/></svg>`}
