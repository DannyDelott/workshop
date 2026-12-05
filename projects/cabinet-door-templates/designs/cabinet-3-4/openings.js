// Clear front apertures, derived from the same part bounds as the 3D assembly.
export function openingLayout(model) {
  const p=model.parameters,b=name=>model.parts.find(part=>part.name===name).bounds;
  const left=b('Left tail board')[3],right=b('Right tail board')[0];
  const divider=b('Continuous center divider'),shelf=b('Cupboard shelf');
  const top=b('Top pin board')[1],bottom=b('Bottom pin board')[4];
  const strip=b('Beech hinge strip'),floor=b('Left drawer blade')[4];
  const box=(id,name,x,y,x2,y2,note='')=>({id,name,x,y,w:x2-x,h:y2-y,note});
  const drawers=model.parts.filter(part=>/drawer front$/.test(part.name)).map((part,i)=>{
    const [x,y,,x2,y2]=part.bounds,c=p.drawer_fit_clearance;
    return box('drawer-'+i,part.name.replace(' front',' opening'),x-c,y-c,x2+c,y2+c);
  });
  return {width:p.width,height:p.height,strip,
    openings:[box('cupboard-upper','Upper cupboard',strip[3],shelf[4],divider[0],top,'Width at hinge strip; hinge hardware excluded.'),
      box('cupboard-lower','Lower cupboard',strip[3],floor,divider[0],shelf[1],'Width at hinge strip; hinge hardware excluded.'),
      box('cubby','Upper right cubby',divider[3],b('Open niche shelf')[4],right,top,'Same 3:4 proportion as the case · 7/24 scale.'),...drawers],
    case:box('case','Whole case',0,0,p.width,p.height),
    cupboard:box('cupboard','Whole cupboard opening',strip[3],floor,divider[0],top,'Width at hinge strip; clear height includes both shelf compartments.'),
    shelf, left,right,bottom,top,divider,floor};
}
const gcd=(a,b)=>b?gcd(b,a%b):a;
export function proportion(w,h) {
  // Find a small exact common unit; don't manufacture tidy ratios for fitted openings.
  const wi=Math.round(w/25.4*64),hi=Math.round(h/25.4*64),g=gcd(wi,hi);
  if(Math.max(wi/g,hi/g)<=14)return {unit:g/64*25.4,x:wi/g,y:hi/g,exact:true};
  return {unit:w,x:1,y:h/w,exact:false};
}
export function createOpeningView({root,model,format}) {
  const layout=openingLayout(model),all=[layout.case,layout.cupboard,...layout.openings];
  const inch=n=>format(n/25.4)+'″',count=n=>Number(n.toFixed(3)).toString();
  let selected='case';
  root.innerHTML=`<div class="opening-tools"><label>Measure <select aria-label="Measure opening">${all.map(o=>`<option value="${o.id}">${o.name}</option>`).join('')}</select></label><span>Front elevation · fronts omitted</span></div><div class="opening-drawing"></div><div class="opening-readout" aria-live="polite"></div>`;
  const select=root.querySelector('select'),drawing=root.querySelector('.opening-drawing'),readout=root.querySelector('.opening-readout');
  function render() {
    const a=all.find(o=>o.id===selected),r=proportion(a.w,a.h),H=layout.height,W=layout.width;
    const rect=(x,y,w,h,attrs='')=>`<rect x="${x}" y="${H-y-h}" width="${w}" height="${h}" ${attrs}/>`;
    const text=(x,y,value,attrs='')=>`<text x="${x}" y="${y}" ${attrs}>${value}</text>`;
    // Both bars use the SAME unit. Partial terminal bands retain their true length.
    function band(x,y,length,vertical=false) {
      let out='';
      for(let i=0;i<Math.ceil(length/r.unit-1e-8);i++) {
        const size=Math.min(r.unit,length-i*r.unit);
        out+=rect(x+(vertical?0:i*r.unit),y+(vertical?i*r.unit:0),vertical?8:size,vertical?size:8,`fill="${i%2?'#fff':'#242820'}" stroke="#242820" stroke-width=".8"`);
      }
      return out;
    }
    let svg=`<svg viewBox="-62 -28 ${W+128} ${H+110}" role="img" aria-label="Cabinet clear openings with proportional bands"><title>${a.name}: ${inch(a.w)} wide by ${inch(a.h)} high</title>`;
    svg+=rect(0,0,W,H,'fill="#d6c7ad" stroke="#7b715f"');
    for(const o of layout.openings) {
      // The strip is in front of the cupboard; show the rear space separately.
      svg+=rect(o.x,o.y,o.w,o.h,`class="opening-cell${o.id===selected?' active':''}" data-opening="${o.id}"`);
      const cx=o.x+o.w/2,cy=H-o.y-o.h/2;
      svg+=text(cx,cy-7,inch(o.w)+' × '+inch(o.h),'class="opening-size"');
      const name=o.id.startsWith('drawer')?'Drawer':o.name.replace(' cupboard','').replace('Upper right ','');
      svg+=text(cx,cy+14,name,'class="opening-name"');
    }
    if(selected==='case'||selected==='cupboard')svg+=rect(a.x,a.y,a.w,a.h,'fill="none" stroke="#365b43" stroke-width="2.5"');
    // Extension lines connect the chosen aperture to the bars outside the case.
    const top=H-a.y-a.h,bottom=H-a.y;
    svg+=`<g stroke="#777d70" stroke-width=".7" stroke-dasharray="3 3"><path d="M${a.x} ${bottom}V${H+24} M${a.x+a.w} ${bottom}V${H+24} M${a.x+a.w} ${top}H${W+24} M${a.x+a.w} ${bottom}H${W+24}"/></g>`;
    svg+=band(a.x,-24,a.w)+band(W+16,a.y,a.h,true);
    svg+=text(a.x+a.w/2,H+47,`${inch(a.w)} · ${count(r.x)} ${r.x===1?'part':'parts'}`,'class="band-label"');
    svg+=`<text transform="translate(${W+44} ${top+a.h/2}) rotate(-90)" class="band-label">${inch(a.h)} · ${r.exact?'':'≈ '}${count(r.y)} parts</text>`;
    svg+='</svg>';drawing.innerHTML=svg;
    const ratio=`${count(r.x)}:${count(r.y)}`;
    readout.innerHTML=`<strong>${a.name} · ${r.exact?'':'≈ '}${ratio}</strong><span>One band = ${inch(r.unit)}${r.exact?'':' · width reference; partial end band'}</span>${a.note?`<small>${a.note}</small>`:''}`;
    select.value=selected;
  }
  select.onchange=()=>{selected=select.value;render();};
  drawing.onclick=e=>{const id=e.target.closest('[data-opening]')?.dataset.opening;if(id){selected=id;render();}};
  render();
  return {layout};
}
