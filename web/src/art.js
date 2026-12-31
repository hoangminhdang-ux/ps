function artRaw(l,v=0){
  const r=rng(l.id*131+v*17+7);
  const [sky,mid,acc]=PALETTES[Math.floor(r()*PALETTES.length)];
  const green='#7FA99A';let g='';
  const sunX=40+r()*320;
  g+=`<circle cx="${sunX}" cy="${40+r()*20}" r="16" fill="#fff" opacity=".7"/>`;
  if(OFFL(l)){
    const x=118,w=164,fh=34,top=232-5*fh;
    g+=`<rect x="40" y="120" width="78" height="112" fill="${mid}" opacity=".7"/><rect x="282" y="104" width="80" height="128" fill="${mid}" opacity=".7"/>`;
    g+=`<rect x="${x}" y="${top}" width="${w}" height="${5*fh}" fill="#fff"/><rect x="${x-4}" y="${top-6}" width="${w+8}" height="6" fill="${acc}"/>`;
    for(let i=0;i<5;i++){const y=top+i*fh;g+=`<rect x="${x+8}" y="${y+6}" width="${w-16}" height="${fh-10}" fill="${acc}" opacity="${i<4?.28:.45}"/>`}
    for(let xx=x+14;xx<x+w-6;xx+=13)g+=`<path d="M${xx} ${top+2}V${232-fh+2}" stroke="${acc}" stroke-width="2.5" opacity=".6"/>`;
    g+=`<rect x="${x+62}" y="${232-26}" width="40" height="26" fill="${acc}" opacity=".6"/><circle cx="${x-16}" cy="214" r="16" fill="${green}"/>`;
  }
  else if(l.type==='Apartment'||l.type==='Studio'){
    [[50+r()*30,40+r()*30,96],[190+r()*40,85+r()*35,110]].forEach(([x,top,w])=>{
      g+=`<rect x="${x}" y="${top}" width="${w}" height="${232-top}" fill="${mid}"/>`;
      for(let y=top+14;y<218;y+=17)for(let xx=x+10;xx<x+w-12;xx+=17)g+=`<rect x="${xx}" y="${y}" width="9" height="9" fill="#fff" opacity="${r()>.3?.8:.35}"/>`;
    });
    g+=`<circle cx="${30+r()*30}" cy="214" r="18" fill="${green}"/><circle cx="${350+r()*20}" cy="216" r="16" fill="${green}"/>`;
  }else if(l.type==='House'){
    const f=l.floors,fh=34,x=150,w=100,top=232-f*fh;
    g+=`<rect x="58" y="${232-(f-1)*fh-10}" width="92" height="${(f-1)*fh+10}" fill="${mid}" opacity=".7"/><rect x="250" y="${232-(f+1)*fh+20}" width="92" height="${(f+1)*fh-20}" fill="${mid}" opacity=".7"/>`;
    g+=`<rect x="${x}" y="${top}" width="${w}" height="${f*fh}" fill="#fff"/>`;
    for(let i=0;i<f;i++){const y=top+i*fh;
      if(i<f-1){g+=`<rect x="${x+14}" y="${y+7}" width="72" height="18" fill="${acc}" opacity=".35"/><path d="M${x+6} ${y+fh-3}H${x+w-6}" stroke="${acc}" stroke-width="2.5"/>`;
        if(r()>.4)g+=`<circle cx="${x+18+r()*64}" cy="${y+fh-9}" r="6" fill="${green}"/>`;}
    }
    g+=`<rect x="${x+20}" y="${232-26}" width="60" height="26" fill="${acc}" opacity=".55"/><rect x="${x-4}" y="${top-6}" width="${w+8}" height="6" fill="${acc}"/>`;
  }else{
    g+=`<rect x="70" y="150" width="250" height="82" fill="#fff"/><rect x="60" y="143" width="270" height="8" fill="${acc}"/>`;
    g+=`<rect x="125" y="98" width="165" height="46" fill="#fff"/><rect x="116" y="92" width="183" height="7" fill="${acc}"/>`;
    g+=`<rect x="90" y="168" width="78" height="44" fill="${acc}" opacity=".3"/><rect x="190" y="168" width="44" height="64" fill="${acc}" opacity=".5"/><rect x="250" y="168" width="52" height="44" fill="${acc}" opacity=".3"/><rect x="145" y="108" width="125" height="24" fill="${acc}" opacity=".3"/>`;
    g+=`<rect x="349" y="190" width="6" height="42" fill="${acc}"/><circle cx="352" cy="178" r="28" fill="${green}"/><circle cx="40" cy="214" r="18" fill="${green}"/>`;
  }
  g+=`<rect x="0" y="232" width="400" height="36" fill="${acc}" opacity=".18"/>`;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 267" width="400" height="267" preserveAspectRatio="xMidYMid slice"><rect width="400" height="267" fill="${sky}"/>${g}</svg>`;
  return 'data:image/svg+xml,'+encodeURIComponent(svg);
}