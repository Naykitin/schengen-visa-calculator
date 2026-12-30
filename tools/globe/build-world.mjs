// Usage: npm i --no-save world-atlas@2.0.2 topojson-client d3-geo world-countries && node tools/globe/build-world.mjs src/globe/world.json
// Borders: Natural Earth (public domain). Land dots and simplified outlines for the globe and the flat map
import fs from 'fs'
import {createRequire} from 'module'
import * as topo from 'topojson-client'
import {geoContains,geoBounds} from 'd3-geo'
const req=createRequire(import.meta.url)
const load=f=>JSON.parse(fs.readFileSync(req.resolve('world-atlas/'+f)))
const wc=req('world-countries')
const byN=Object.fromEntries(wc.map(c=>[c.ccn3,c])), byA=Object.fromEntries(wc.map(c=>[c.cca2,c]))
const fix={Kosovo:'XK','N. Cyprus':'CY',Somaliland:'SO'}
function feats(file){
  const t=load(file), gs=t.objects.countries.geometries, m={}
  for(const g of gs){
    const a=byN[g.id]?.cca2||fix[g.properties.name]; if(!a||a==='AQ'){console.log(file,'skip',g.properties.name);continue}
    const polys=g.type==='Polygon'?[g.arcs]:g.arcs
    for(const p of polys){
      let owner=a
      if(a==='RU'){ // Crimea -> Ukraine
        const pts=topo.feature(t,{type:'Polygon',arcs:p}).geometry.coordinates[0]
        const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1])
        if(Math.min(...xs)>32&&Math.max(...xs)<37&&Math.min(...ys)>44&&Math.max(...ys)<46.5){owner='UA';console.log(file,'crimea moved')}
      }
      (m[owner]??=[]).push({type:'Polygon',arcs:p})
    }
  }
  return Object.fromEntries(Object.entries(m).map(([a,ps])=>[a,topo.merge(t,ps)]))
}
const hi=feats('countries-50m.json'), lo=feats('countries-110m.json')
const codes=Object.keys(hi).filter(a=>byA[a]).sort()
const near=a=>{const [y,x]=byA[a].latlng;return x>-26&&x<50&&y>32&&y<72&&a!=='RU'}
const c=codes.map(a=>[a,...byA[a].latlng,(byA[a].unMember||['VA','PS','XK'].includes(a))?1:0])
const lines=[]
codes.forEach((a,i)=>{const g=near(a)||!lo[a]?hi[a]:lo[a]
  for(const p of g.coordinates)for(const r of p)if(r.length>3){const k=[];let px,py
    r.forEach(([x,y],j)=>{const X=Math.round(x*100),Y=Math.round(y*100);if(j&&j<r.length-1&&Math.hypot(X-px,Y-py)<(near(a)?8:25))return;k.push(X,Y);px=X;py=Y});if(k.length>6)lines.push([i,k])}})
const B=codes.map(a=>geoBounds(hi[a])), F=codes.map(a=>hi[a])
const inB=([[w,s],[e,n]],x,y)=>y>=s&&y<=n&&(w<=e?x>=w&&x<=e:x>=w||x<=e)
const dots=[],cnt=codes.map(()=>0)
const eu=(x,y)=>x>-12&&x<46&&y>34&&y<71.5
function pass(st,test,sz){let row=0
  for(let y=-56;y<83.5;y+=st,row++){const dx=st/Math.cos(y*Math.PI/180)
    for(let x=-180+(row%2)*dx/2;x<180;x+=dx){if(!test(x,y))continue
      for(let i=0;i<F.length;i++)if(inB(B[i],x,y)&&geoContains(F[i],[x,y])){dots.push(Math.round(x*100),Math.round(y*100),i,sz);cnt[i]++;break}}}}
pass(.9,(x,y)=>!eu(x,y),1); pass(.5,eu,0)
codes.forEach((a,i)=>{if(!cnt[i]){const [y,x]=byA[a].latlng;dots.push(Math.round(x*100),Math.round(y*100),i,0)}})
fs.writeFileSync(process.argv[2],JSON.stringify({c,lines,dots}))
console.log(codes.length,'countries',dots.length/4,'dots',lines.length,'lines')
