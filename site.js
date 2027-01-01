(() => {
  'use strict';
  const one = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const show = el => { el.hidden = false; };
  async function copyText(text,trigger) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const control = document.createElement('textarea');
      control.value = text;
      control.style.cssText = 'position:fixed;left:-10000px;top:0';
      document.body.append(control);
      control.select();
      let copied=false;
      try { copied=document.execCommand('copy'); } catch {}
      control.remove();
      trigger.focus({preventScroll:true});
      return copied;
    }
  }
  const copy = one('.copy');
  show(copy);
  let timer;
  copy.addEventListener('click', async () => {
    const ok=await copyText(one('.address').textContent,copy);
    one('#copied').textContent = ok?'Email copied':'Select the email address to copy';
    clearTimeout(timer);
    timer=setTimeout(()=>{one('#copied').textContent='';},2600);
  });
  const nav=all('.main-nav a');
  const sections=nav.map(link=>one(link.hash));
  function updateNav() {
    const bottom=scrollY+innerHeight>=document.documentElement.scrollHeight-3;
    let current=0;
    sections.forEach((section,i)=>{if(section.getBoundingClientRect().top<Math.min(innerHeight*.2,180))current=i;});
    nav.forEach((link,i)=>{
      if(i===(bottom?nav.length-1:current))link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll',updateNav,{passive:true});
  addEventListener('resize',updateNav);
  updateNav();
  const dialog = one('#lightbox');
  const frame = one('.light-img');
  const large = frame.querySelector('img');
  const magnify = one('.magnify');
  function zoom(actual, x=0.5, y=0.5) {
    frame.classList.toggle('actual',actual);
    magnify.textContent=actual ? 'Fit to window' : 'Actual size';
    frame.scrollLeft = actual ? large.naturalWidth*x - frame.clientWidth/2 : 0;
    frame.scrollTop = actual ? large.naturalHeight*y - frame.clientHeight/2 : 0;
  }
  // A portable copy embeds the original images. A data URL can be saved but
  // most browsers disallow navigating the current tab directly to that URL.
  all('a.zoom[data-file]').forEach(link => {
    link.href = link.querySelector('img').src;
    link.download = link.dataset.file;
  });
  if(typeof dialog.showModal === 'function') {
    all('a.zoom').forEach(link => link.addEventListener('click',event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const image=link.querySelector('img');
      one('#light-caption').textContent = image.alt;
      large.alt = image.alt;
      large.src = image.src;
      frame.scrollTop=frame.scrollLeft=0;
      const full = one('.open-file');
      full.href = image.src;
      if (link.dataset.file) {
        full.download = link.dataset.file;
        full.removeAttribute('target');
        full.textContent = 'Save image';
      }
      zoom(false);
      dialog.showModal();
    }));
    magnify.addEventListener('click',()=>zoom(!frame.classList.contains('actual')));
    large.addEventListener('click',event=>{
      const rect=large.getBoundingClientRect();
      zoom(!frame.classList.contains('actual'), (event.clientX-rect.left)/rect.width, (event.clientY-rect.top)/rect.height);
    });
    dialog.addEventListener('click',event=>{
      const r=dialog.getBoundingClientRect();
      if(event.target === dialog && (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom)) dialog.close();
    });
  }

  // Only a published page with an explicitly configured counter makes a request.
  const globe = one('.visitors');
  const canvas = one('#earth');
  const ctx = canvas.getContext('2d');
  const data = window.globeData;
  if (!data || !ctx) return;
  const mobile = matchMedia('(max-width:820px)');
  function placeGlobe() {
    const parent = one(mobile.matches ? 'main' : '.profile');
    const before = mobile.matches ? one('footer') : null;
    if (parent !== globe.parentNode) {
      // Keep an embedded frame alive on a layout change.
      if (parent.moveBefore) parent.moveBefore(globe,before);
      else if (!globe.querySelector('iframe')) parent.insertBefore(globe,before);
    }
    updateNav();
  }
  mobile.addEventListener('change',placeGlobe);
  placeGlobe();
  show(globe);
  const hkt = new Intl.DateTimeFormat('en-GB', {
    timeZone:'Asia/Hong_Kong', hour:'2-digit', minute:'2-digit', hourCycle:'h23'
  });
  function tick() {
    const now = new Date();
    one('#hkt').textContent = hkt.format(now) + ' HKT';
    one('#hkt').dateTime = now.toISOString();
  }
  tick();
  setInterval(tick,10000);

  // Orthographic projection. Dragging only changes the viewing angle.
  const rad = Math.PI/180, radius = 71;
  const home = [114.17,22.32];
  let [lng,lat] = home;
  let counts = [];
  ctx.setTransform(2,0,0,2,148,148);
  function draw() {
    const ca = Math.cos(lat*rad), sa = Math.sin(lat*rad);
    function project(lon,phi) {
      const delta = rad*(lon-lng);
      const a = Math.cos(phi*rad), b = Math.sin(phi*rad);
      const c = a*Math.cos(delta);
      if (sa*b+ca*c<0) return null;
      return [radius*a*Math.sin(delta),radius*(sa*c-ca*b)];
    }
    function dot(x,y,r,color) {
      ctx.beginPath();
      ctx.fillStyle = color;
      ctx.arc(x,y,r,0,2*Math.PI);
      ctx.fill();
    }
    ctx.clearRect(-74,-74,148,148);
    const sea = ctx.createRadialGradient(-30,-35,1,0,0,radius);
    sea.addColorStop(0,'#ffffff');
    sea.addColorStop(1,'#edf4f7');
    dot(0,0,radius,sea);
    ctx.strokeStyle = '#adc6cf';
    ctx.lineWidth = .65;
    ctx.stroke();
    ctx.strokeStyle = '#cadde4';
    ctx.lineWidth = .45;
    ctx.beginPath();
    function grid(start,end,point) {
      let pen = false;
      for (let i=start; i<=end; i+=2) {
        const p = point(i);
        if (p) {
          if (pen) ctx.lineTo(...p);
          else ctx.moveTo(...p);
        }
        pen = !!p;
      }
    }
    for (let i=-180; i<180; i+=30) grid(-90,90,j=>project(i,j));
    for (let i=-60; i<=60; i+=30) grid(-180,180,j=>project(j,i));
    ctx.stroke();
    ctx.fillStyle = '#528094';
    ctx.beginPath();
    for (const row of data.land) {
      for (let i=1; i<row.length; i++) {
        const p = project(row[i],row[0]);
        if (!p) continue;
        ctx.moveTo(p[0]+.83,p[1]);
        ctx.arc(...p,.83,0,2*Math.PI);
      }
    }
    ctx.fill();
    const pin = project(...home);
    if (pin) {
      dot(...pin,5,'#fff');
      dot(...pin,3.6,'#b64029');
    }
    for (const {region,n} of counts) {
      const pos = data.regions[region];
      const p = pos && project(...pos);
      if (!p) continue;
      const size = Math.min(5.7,1.5+Math.log2(n+1)*.46);
      dot(...p,size+1,'#ffffff');
      dot(...p,size,region==='HK'?'#b64029':'#074b66');
    }
  }
  function rotate(x,y) {
    lng = x%360;
    lat = Math.max(-90, Math.min(90,y));
    draw();
  }
  let drag;
  canvas.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {x:e.clientX,y:e.clientY,lng,lat};
  });
  canvas.addEventListener('pointermove',e=>{
    if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
    const step = 150/canvas.clientWidth;
    rotate(drag.lng-(e.clientX-drag.x)*step,drag.lat+(e.clientY-drag.y)*step);
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;});
  canvas.addEventListener('keydown',e=>{
    const position = {ArrowLeft:[lng-15,lat], ArrowRight:[lng+15,lat],
      ArrowUp:[lng,lat+12], ArrowDown:[lng,lat-12], Home:home}[e.key];
    if (Array.isArray(position)) {
      e.preventDefault();
      rotate(...position);
    }
  });
  one('#center').addEventListener('click',()=>rotate(...home));
  draw();

  const status = one('.stats');
  function installVisitorMap(widget,flatOnly=false) {
    let url;
    try { url = new URL(widget,location.href); } catch { return; }
    if (url.origin !== 'https://mapmyvisitors.com' || url.pathname !== '/globe.js' ||
        url.username || url.password || !url.searchParams.get('d')?.trim()) return;
    const report = one('.visitor-target');
    const host = document.createElement('div');
    host.className = 'visitor-widget loading';
    canvas.before(host);

    // The provider measures its parent. Mount in the visible sidebar or mobile footer.
    const script = document.createElement('script');
    script.id = 'mmvst_globe';
    script.type = 'text/javascript';
    script.async = true;
    script.referrerPolicy = 'strict-origin-when-cross-origin';
    script.src = url.href;
    const watch = new MutationObserver(ready);
    const timer = setTimeout(unavailable,15000);
    function stop() {
      watch.disconnect();
      clearTimeout(timer);
      host.removeEventListener('load',ready,true);
      script.onerror = null;
    }
    function unavailable() {
      stop();
      host.remove();
      globe.dataset.mapState = 'unavailable';
      canvas.setAttribute('aria-label','Visitor map unavailable. Local globe centered on Hong Kong.');
      report.title = 'Map unavailable. Open visitor statistics.';
      show(report);
    }
    function display(kind) {
      if (!host.isConnected) return;
      stop();
      canvas.hidden = true;
      host.classList.remove('loading');
      globe.dataset.mapState = kind;
      const nativeLink = Array.from(host.querySelectorAll('a')).find(a=>
        a.href.replace(/\/$/,'')===report.href && a.querySelector('canvas,svg,img'));
      if (nativeLink) {
        nativeLink.target = '_blank';
        nativeLink.rel = 'noopener noreferrer';
        nativeLink.setAttribute('aria-label',report.getAttribute('aria-label'));
        nativeLink.title = report.title;
      } else {
        // A bare canvas or cross-origin frame also needs a clickable surface.
        show(report);
      }
      const city = document.createElement('b');
      city.textContent = 'Hong Kong';
      one('#center').replaceWith(city);
    }
    function ready() {
      const visible = Array.from(host.querySelectorAll('canvas,svg,iframe,img')).some(el=>
        el.clientWidth > 32 && el.clientHeight > 32 &&
        (el.tagName !== 'IMG' || el.naturalWidth > 32));
      if (visible) display('globe');
    }
    function flatMap() {
      // Only a failed script request can start a second embed. A loaded but
      // slow globe may already have counted the visit, so don't retry on timeout.
      stop();
      globe.dataset.mapState = 'loading-map';
      const map = new URL('/map.png',url);
      map.searchParams.set('d',url.searchParams.get('d'));
      map.searchParams.set('cl','ffffff');
      const link = report.cloneNode(false);
      link.className = 'visitor-image';
      link.hidden = false;
      const image = document.createElement('img');
      image.alt = 'Map of recent visits. Open visitor statistics.';
      const deadline = setTimeout(unavailable,12000);
      image.onerror = () => { clearTimeout(deadline); unavailable(); };
      image.onload = () => {
        clearTimeout(deadline);
        if (image.naturalWidth > 32) display('map');
        else unavailable();
      };
      host.classList.add('flat');
      link.append(image);
      host.replaceChildren(link);
      image.src = map.href;
    }
    globe.dataset.mapState = 'loading';
    if (flatOnly) return flatMap();
    script.onerror = flatMap;
    host.addEventListener('load',ready,true);
    watch.observe(host,{childList:true,subtree:true,attributes:true});
    host.append(script);
  }
  // Only the published personal homepage loads the configured provider.
  if (location.origin !== 'https://ezacngm.github.io' ||
      !['/', '/index.html'].includes(location.pathname)) return;
  status.hidden = true;
  if (globe.dataset.globeSrc) return installVisitorMap(globe.dataset.globeSrc);
  const endpoint = one('meta[name="visitor-endpoint"]')?.content.trim();
  if (!endpoint || !endpoint.startsWith('https://')) return;
  async function visits() {
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(),5500);
    try {
      const resp = await fetch(endpoint, {method:'POST', mode:'cors', credentials:'omit',
        referrerPolicy:'no-referrer',cache:'no-store',signal:controller.signal});
      if (!resp.ok) throw new Error('Visitor service unavailable');
      const {regions} = await resp.json();
      if (!Array.isArray(regions) || !regions.every(r=>/^[A-Z]{2}$/.test(r.region)
        && Number.isSafeInteger(r.n) && r.n>0)) throw new Error('Invalid region total');
      counts = regions;
      const names = typeof Intl.DisplayNames === 'function'
        ? new Intl.DisplayNames(['en'],{type:'region'}) : null;
      const total = counts.reduce((sum,r)=>sum+r.n,0);
      status.textContent = total.toLocaleString('en')+(total===1?' page view':' page views');
      show(status);
      const list = one('.regions ul');
      for (const {region,n} of counts) {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type='button';
        button.textContent = region==='XX'?'Unknown':(names?.of(region)||region);
        const number = document.createElement('span');
        number.textContent=n.toLocaleString('en');
        button.appendChild(number);
        const position = data.regions[region];
        if (position) button.addEventListener('click',()=>rotate(...position));
        else button.disabled = true;
        item.appendChild(button);
        list.appendChild(item);
      }
      if (counts.length) show(one('.regions'));
      draw();
    } catch {
      status.textContent='Visitor map · Offline';
      show(status);
    } finally {
      clearTimeout(timeout);
    }
  }
  visits();
})();
