'use strict';
(() => {
  const {categories, products,fruitGroups,fruitProducts,demoCatalog} = window.DUO_DATA;
  const $ = id => document.getElementById(id);
  const device=$('device'),stage=$('stage'),space=$('device-space'),screen=$('screen'),scroll=$('product-scroll'),grid=$('product-grid');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const primaryNav=$('primary-nav');
  const secondaryNav=$('secondary-nav'),tertiaryNav=$('tertiary-nav');
  let scheme='a',mode='compact',scale=1,frame=0,animating=false,physical=null;
  let primaryIndex=0,section='recommend',fruitFilter='全部',deliveryFilter='';
  const demoOrders=new Map();
  let allFruitOrder=[];
  const savedScroll=new Map(),dragCleanups=[];
  const text=(tag,value,className)=>{const el=document.createElement(tag);el.textContent=value;if(className)el.className=className;return el;};
  function render(){
    categories.forEach((category,i)=>{
      const item=text('button','','category-button'+(!i?' active':''));item.type='button';item.dataset.category=i;item.setAttribute('aria-pressed',String(!i));
      const icon=text('span','','category-icon'),img=new Image();img.src=category.image;img.alt='';img.draggable=false;icon.append(img);item.append(icon,text('span',category.name));
      item.onclick=()=>selectPrimary(i);primaryNav.append(item);
    });
    renderSecondary();
    fruitGroups.forEach(label=>{const item=text('button',label,'tertiary-button');item.type='button';item.dataset.fruit=label;item.onclick=()=>selectFruit(label);tertiaryNav.append(item);});
    device.querySelectorAll('.delivery [data-delivery]').forEach(item=>{item.onclick=()=>selectDelivery(item.dataset.delivery);});
    renderProductFlow();
  }
  function renderSecondary(){
    secondaryNav.replaceChildren(...demoCatalog.categories[primaryIndex].subcategories.map((label,i)=>{
      const item=text('button','','subcategory-button');item.type='button';item.append(text('span',label,'subcategory-label'));
      item.dataset.section=i===0?'recommend':primaryIndex===0&&label==='时令水果'?'fruit':'category:'+label;
      item.onclick=()=>selectSection(item.dataset.section);return item;
    }));
    secondaryNav.scrollLeft=0;
  }
  function selectPrimary(next){
    if(animating||next===primaryIndex)return;
    endCategoryDrag();savedScroll.set(viewKey(),scroll.scrollTop);
    primaryIndex=next;section='recommend';fruitFilter='全部';deliveryFilter='';
    renderSecondary();renderProductFlow();scroll.scrollTop=0;secondaryNav.scrollTop=0;tertiaryNav.scrollLeft=0;
  }
  function shuffled(items){
    const order=[...items];for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}return order;
  }
  function demoProducts(){
    const key=primaryIndex+':'+section;if(demoOrders.has(key))return demoOrders.get(key);
    const label=section==='recommend'?'为您推荐':section.slice(9),ids=demoCatalog.categories[primaryIndex].groups[label]||[];
    const count=Math.max(8,ids.length),items=Array.from({length:count},(_,i)=>{
      const base=demoCatalog.products[ids[i%ids.length]],variant=Math.floor(i/ids.length);
      return {...base,id:'demo-'+key+'-'+i,name:base.name+(variant?' · '+(variant+1)+'件组合':''),price:variant?Number((base.price*(1+variant*.65)).toFixed(1)):base.price,delivery:i%2?'全国配':'极速达'};
    });
    const result=shuffled(items);demoOrders.set(key,result);return result;
  }
  function productCard(product){
      const card=text('article','','product-card');card.dataset.productId=product.id;
      const imageBox=text('div','','product-image-button');
      (product.imageLayers||[product.image]).forEach((src,i,layers)=>{const img=new Image();img.src=src;img.alt=i===layers.length-1?product.name:'';img.className='product-image'+(product.imageLayers?' fruit-image-layer':'')+(product.imageLayers&&layers.length>1&&i===0?' fruit-image-base':'');img.draggable=false;imageBox.append(img);});
      if(product.imageLayers)imageBox.classList.add('fruit-image');
      const info=text('div','','product-info'),description=text('div','','product-open');
      const name=text('h3','','product-name');
      if(product.delivery==='极速达')name.append(text('span','极速达','delivery-badge'));
      name.append(document.createTextNode(product.name));
      description.append(name,text('p',product.description,'product-description'));
      const tags=text('div','','product-tags');product.tags.forEach(t=>{const tag=text('span',t.text);tag.style.color=t.color;tags.append(tag);});description.append(tags);
      const purchase=text('div','','purchase'),price=text('span','','price');const [integer,decimal]=product.price.toFixed(1).split('.');price.append(text('small','¥'),document.createTextNode(integer),text('small','.'+decimal));
      const cart=text('span','','add-button'),cartImage=new Image();cartImage.src='assets/cart.svg';cartImage.alt='';cart.append(cartImage);purchase.append(price,cart);info.append(description,purchase);
      if(product.ranking){const rank=text('div','','ranking');rank.append(text('b','榜单'),document.createTextNode(product.ranking+' ›'));info.append(rank);}
      card.append(imageBox,info);return card;
  }
  function renderProductFlow(){
    const fruit=primaryIndex===0&&section==='fruit';
    grid.classList.toggle('fruit-flow',fruit);device.dataset.section=fruit?'fruit':'recommend';
    tertiaryNav.hidden=!fruit;
    primaryNav.querySelectorAll('[data-category]').forEach(item=>{const active=Number(item.dataset.category)===primaryIndex;item.classList.toggle('active',active);item.setAttribute('aria-pressed',String(active));});
    secondaryNav.querySelectorAll('[data-section]').forEach(item=>{const active=item.dataset.section===section;item.classList.toggle('active',active);item.setAttribute('aria-pressed',String(active));});
    tertiaryNav.querySelectorAll('button').forEach(item=>{const active=item.dataset.fruit===fruitFilter;item.classList.toggle('active',active);item.setAttribute('aria-pressed',String(active));});
    device.querySelectorAll('.delivery [data-delivery]').forEach(item=>item.setAttribute('aria-pressed',String(item.dataset.delivery===deliveryFilter)));
    const source=fruit?(fruitFilter==='全部'?allFruitOrder:fruitProducts.filter(p=>p.group===fruitFilter)):primaryIndex===0&&section==='recommend'?products:demoProducts();
    const visible=deliveryFilter?source.filter(p=>p.delivery===deliveryFilter):source;
    const headings=fruit&&fruitFilter!=='全部'?[text('h2',fruitFilter,'fruit-heading')]:[];
    if(!visible.length){grid.replaceChildren(...headings,text('div','当前筛选暂无演示商品','empty-state'));return;}
    const cards=visible.map(productCard);
    if(fruit){const container=text('div','','fruit-products');container.setAttribute('aria-label',fruitFilter==='全部'?'全部水果':fruitFilter);container.append(...cards);grid.replaceChildren(...headings,container);}
    else grid.replaceChildren(...cards);
  }
  function viewKey(){return primaryIndex+':'+section+':'+(section==='fruit'?fruitFilter:'')+':'+deliveryFilter;}
  function selectSection(next){
    if(next===section||animating)return;
    endCategoryDrag();savedScroll.set(viewKey(),scroll.scrollTop);section=next;
    if(section==='fruit'){fruitFilter='全部';shuffleAllFruit();tertiaryNav.scrollLeft=0;}
    renderProductFlow();scroll.scrollTop=section==='fruit'?0:savedScroll.get(viewKey())||0;
    secondaryNav.scrollLeft=0;
  }
  function shuffleAllFruit(){allFruitOrder=shuffled(fruitProducts);}
  function selectFruit(next){
    if(animating||(next===fruitFilter&&next!=='全部'))return;
    endCategoryDrag();if(next==='全部')shuffleAllFruit();
    fruitFilter=next;renderProductFlow();scroll.scrollTop=0;
  }
  function selectDelivery(next){
    if(animating)return;
    endCategoryDrag();deliveryFilter=deliveryFilter===next?'':next;
    renderProductFlow();scroll.scrollTop=0;
  }
  function sizeFor(value){const wide=value==='wide';return {w:wide?951:466,h:wide?669:678,outerW:wide?1031:525,outerH:wide?749:732,insetX:wide?40:29,insetY:wide?40:27};}
  function layout(value){const size=sizeFor(value);scale=Math.max(.15,Math.min(1,(stage.clientWidth-32)/size.outerW,(stage.clientHeight-22)/size.outerH));space.style.width=size.outerW*scale+'px';space.style.height=size.outerH*scale+'px';device.style.width=size.w+'px';device.style.height=size.h+'px';device.style.left=size.insetX*scale+'px';device.style.top=size.insetY*scale+'px';device.style.transform=`scale(${scale})`;return size;}
  function anchor(){const top=scroll.getBoundingClientRect().top;for(const card of grid.querySelectorAll('.product-card')){const r=card.getBoundingClientRect();if(r.bottom>top+4)return {id:card.dataset.productId,offset:(r.top-top)/scale,atStart:scroll.scrollTop<=0};}return null;}
  function restoreAnchor(a){if(!a)return;if(a.atStart){scroll.scrollTop=0;return;}const card=[...grid.querySelectorAll('.product-card')].find(c=>c.dataset.productId===a.id);if(card)scroll.scrollTop+=(card.getBoundingClientRect().top-scroll.getBoundingClientRect().top)/scale-a.offset;}
  function lerp(a,b,p){return a+(b-a)*p;}
  function endCategoryDrag(){
    dragCleanups.forEach(cleanup=>cleanup());
  }
  function setMode(next){endCategoryDrag();mode=next;device.dataset.mode=mode;$('compact-mode').setAttribute('aria-pressed',String(mode==='compact'));$('wide-mode').setAttribute('aria-pressed',String(mode==='wide'));}
  function replica(value){
    const size=sizeFor(value),outer=text('div','','fold-replica');outer.style.width=size.outerW+'px';outer.style.height=size.outerH+'px';
    const clone=device.cloneNode(true);clone.removeAttribute('id');clone.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
    clone.className='device fold-device';clone.dataset.mode=value;clone.style.cssText=`position:absolute;left:${size.insetX}px;top:${size.insetY}px;width:${size.w}px;height:${size.h}px;transform:none;visibility:visible;pointer-events:none;`;
    clone.querySelectorAll('[tabindex]').forEach(n=>n.removeAttribute('tabindex'));outer.append(clone);
    const offsets=['.primary-nav','.secondary-nav','.tertiary-nav','.product-scroll'].map(selector=>({selector,x:device.querySelector(selector).scrollLeft,y:device.querySelector(selector).scrollTop}));
    return {outer,offsets};
  }
  function applyOffsets(rep,offsets){offsets.forEach(v=>{const n=rep.querySelector(v.selector);n.scrollLeft=v.x;n.scrollTop=v.y;});}
  function makeScene(compact,wide,start,a){
    const scene=text('div','','fold-scene');scene.setAttribute('aria-hidden','true');scene.inert=true;
    const assembly=text('div','','fold-assembly'),left=text('div','','fold-leaf fold-left'),right=text('div','','fold-leaf fold-right');
    const leftFace=text('div','','fold-face fold-inner'),rightFace=text('div','','fold-face fold-inner'),back=text('div','','fold-face fold-back');
    const rightReplica=wide.outer.cloneNode(true);rightReplica.style.left='-515.5px';leftFace.append(wide.outer);rightFace.append(rightReplica);back.append(compact.outer);right.append(rightFace);left.append(leftFace,back);
    const spine=text('div','','fold-spine');assembly.append(left,spine,right);scene.append(assembly);document.body.append(scene);
    applyOffsets(wide.outer,wide.offsets);applyOffsets(rightReplica,wide.offsets);applyOffsets(compact.outer,compact.offsets);
    return {scene,assembly,leftFace,rightFace,left,back,spine,leftScreen:leftFace.querySelector('.screen'),rightScreen:rightFace.querySelector('.screen'),backScreen:back.querySelector('.screen'),amount:start,target:start,velocity:0,anchor:a,last:0,start:performance.now()};
  }
  function geometry(value){const size=sizeFor(value),r=stage.getBoundingClientRect(),s=Math.max(.15,Math.min(1,(stage.clientWidth-32)/size.outerW,(stage.clientHeight-22)/size.outerH));return {...size,s,cx:r.left+r.width/2,cy:r.top+r.height/2};}
  function smoothRange(start,end,value){const t=Math.min(1,Math.max(0,(value-start)/(end-start)));return t*t*(3-2*t);}
  function drawFold(){
    const m=physical,p=Math.min(1,Math.max(0,m.amount)),c=geometry('compact'),w=geometry('wide'),bend=Math.sin(Math.PI*p);
    // Hold the right body in place during the main hinge movement. Only
    // reframe near closure, after the moving left cover is over the right body.
    const framing=smoothRange(0,.32,p),sx=lerp(c.s*525/515.5,w.s,framing),sy=lerp(c.s*732/749,w.s,framing);
    // The cover is the LEFT leaf. It closes forward over the right leaf;
    // reversing this same angle opens the cover to the left.
    const x=lerp(c.cx-525*c.s*1.5,w.cx-1031*w.s/2,framing),y=lerp(c.cy-732*c.s/2,w.cy-749*w.s/2,framing);
    m.assembly.style.left=x+'px';m.assembly.style.top=y+'px';m.assembly.style.transform=`scale3d(${sx},${sy},1)`;
    m.scene.style.perspectiveOrigin=`${x+515.5*sx}px ${y+749*sy/2}px`;
    m.left.style.transform=`translateZ(${2.5*(1-p)}px) rotateY(${180*(1-p)}deg)`;
    m.scene.style.setProperty('--fold-shade',String(.1*bend));m.spine.style.opacity=String(.3*bend);
    // Only the LEFT half of the inner display loses focus. The outer display,
    // right inner display and metal rim stay sharp throughout.
    // Keep filters off the shared ancestor to preserve the 3D faces.
    const blur=14*bend,leftFilter=blur>.02?`blur(${blur}px)`:'none';
    m.leftScreen.style.filter=leftFilter;m.backScreen.style.filter='none';
    m.rightScreen.style.filter='none';
    m.rightFace.style.opacity=String(smoothRange(.015,.1,p));
    m.back.style.opacity=String(1-smoothRange(.44,.52,p));
    m.scene.dataset.openness=p.toFixed(3);
  }
  function stop(){cancelAnimationFrame(frame);frame=0;animating=false;if(physical){const a=physical.anchor;physical.scene.remove();physical=null;device.style.visibility='visible';layout(mode);restoreAnchor(a);}}
  function tick(now){
    if(!physical)return;const m=physical,dt=Math.min(1/30,Math.max(.001,(now-(m.last||now-16.7))/1000));m.last=now;
    // A damped hinge retains its angular velocity when the direction is reversed.
    // A slower, critically damped hinge makes the fold direction readable,
    // without a bounce that can look like the cover changes direction.
    const duration=1.25,bounce=0,stiffness=(2*Math.PI/duration)**2,damping=(1-bounce)*4*Math.PI/duration;
    m.velocity+=(stiffness*(m.target-m.amount)-damping*m.velocity)*dt;m.amount+=m.velocity*dt;drawFold();
    if((Math.abs(m.amount-m.target)<.0008&&Math.abs(m.velocity)<.012)||now-m.start>4000){stop();}else frame=requestAnimationFrame(tick);
  }
  function switchMode(next){
    if(next===mode)return;
    if(physical){setMode(next);layout(mode);restoreAnchor(physical.anchor);physical.target=next==='wide'?1:0;physical.start=performance.now();return;}
    const previous=mode,a=anchor(),before=replica(previous);setMode(next);layout(mode);restoreAnchor(a);
    if(reduced.matches)return;
    const after=replica(next),compact=next==='compact'?after:before,wide=next==='wide'?after:before;
    physical=makeScene(compact,wide,previous==='wide'?1:0,a);physical.target=next==='wide'?1:0;device.style.visibility='hidden';animating=true;drawFold();frame=requestAnimationFrame(tick);
  }
  function switchScheme(next){
    if(next===scheme)return;
    endCategoryDrag();if(physical)stop();
    const browsingAnchor=anchor();scheme=next;device.dataset.scheme=scheme;
    $('scheme-a').setAttribute('aria-pressed',String(scheme==='a'));
    $('scheme-b').setAttribute('aria-pressed',String(scheme==='b'));
    layout(mode);restoreAnchor(browsingAnchor);
  }
  $('scheme-a').onclick=()=>switchScheme('a');$('scheme-b').onclick=()=>switchScheme('b');
  $('compact-mode').onclick=()=>switchMode('compact');$('wide-mode').onclick=()=>switchMode('wide');
  // Native touch/trackpad scrolling plus scale-aware mouse dragging. Delay
  // capture until an actual drag, so tapping a filter still activates it.
  function enableDragScroll(element,axis,enabled=()=>true){
    let drag=null,suppressUntil=0;
    const coordinate=e=>axis==='x'?e.clientX:e.clientY,property=axis==='x'?'scrollLeft':'scrollTop';
    const cleanup=()=>{if(!drag)return;const {id,moved}=drag;drag=null;element.classList.remove('is-dragging');if(moved)suppressUntil=performance.now()+200;if(element.hasPointerCapture(id))element.releasePointerCapture(id);};
    dragCleanups.push(cleanup);
    element.addEventListener('pointerdown',e=>{if(animating||!enabled()||e.pointerType!=='mouse'||e.button!==0)return;suppressUntil=0;const rect=element.getBoundingClientRect(),ratio=axis==='x'?rect.width/element.clientWidth:rect.height/element.clientHeight;drag={id:e.pointerId,start:coordinate(e),offset:element[property],ratio,moved:false};});
    element.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const distance=coordinate(e)-drag.start;if(!drag.moved&&Math.abs(distance)<4)return;if(!drag.moved){drag.moved=true;element.setPointerCapture(e.pointerId);element.classList.add('is-dragging');}element[property]=drag.offset-distance/drag.ratio;e.preventDefault();});
    ['pointerup','pointercancel','lostpointercapture'].forEach(type=>element.addEventListener(type,cleanup));
    element.addEventListener('click',e=>{if(performance.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation();}},true);
  }
  enableDragScroll(primaryNav,'x',()=>mode==='compact');enableDragScroll(secondaryNav,'y');enableDragScroll(tertiaryNav,'x');enableDragScroll(scroll,'y');
  $('reset').onclick=()=>{stop();setMode('compact');primaryIndex=0;section='recommend';fruitFilter='全部';deliveryFilter='';allFruitOrder=[];savedScroll.clear();demoOrders.clear();renderSecondary();renderProductFlow();scroll.scrollTop=0;primaryNav.scrollTop=0;primaryNav.scrollLeft=0;secondaryNav.scrollTop=0;tertiaryNav.scrollLeft=0;layout(mode);};
  document.addEventListener('keydown',e=>{if(e.code==='Space'&&!['BUTTON','INPUT','TEXTAREA'].includes(document.activeElement.tagName)){e.preventDefault();switchMode(mode==='compact'?'wide':'compact');}});
  new ResizeObserver(()=>{endCategoryDrag();if(animating)stop();layout(mode);}).observe(stage);
  reduced.addEventListener('change',()=>{if(reduced.matches){stop();layout(mode);}});
  render();layout(mode);
})();
