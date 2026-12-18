'use strict';

// Coordinates are the visible pixels inside the bezel on the 1672 × 941 studio plate.
const plate = { w: 1672, h: 941, x: 685, y: 151, sw: 875, sh: 469 };
function createCamera() {
  const group = $('#camera'), background = $('.studio');
  const {w,h,x,y,sw,sh} = plate;
  Object.assign(background.style, {
    width: (100*w/sw)+'%', height: (100*h/sh)+'%',
    left: (-100*x/sw)+'%', top: (-100*y/sh)+'%'
  });
  let end, distance, current = 0, target = 0, frame = 0, last = 0, flight = null;
  let zone = '', ready = false;
  const smooth = p => p * p * (3 - 2 * p);
  const ramp = (a,b,p) => smooth(clamp((p-a)/(b-a)));
  const interpolate = (a,b,k) => a + (b-a)*k;
  history.scrollRestoration = 'manual';
  window.scrollTo(0,0);

  function resize() {
    const width = group.clientWidth, height = group.clientHeight;
    const compact = matchMedia('(max-width:760px), (max-aspect-ratio:11/10)').matches && height > 480;
    // Keep the entire monitor readable across 4:3, 16:10, 16:9 and ultrawide desktops.
    let pw = Math.max(width, height * 1.56);
    let ph = Math.max(height, width / 2.03);
    let ox = -(pw-width)*.86, oy = -(ph-height)*.36;
    if (compact) {
      pw = width * 1.62;
      ph = pw * h/w;
      ox = width*.5 - (x+sw*.5)/w*pw;
      oy = 0;
    } else if (width/height < 1.36) {
      pw = width * 1.12;
      ox = -.106*width;
    }
    end = {width,height, sx:pw/w*sw/width, sy:ph/h*sh/height, x:ox+pw*x/w, y:oy+ph*y/h};
    // Cancel the difference in X and Y scale for the artwork, so the preview
    // uses the physical monitor's aspect ratio instead of the browser's.
    previews.style.height = (100 * end.sy / end.sx) + '%';
    previews.style.transform = 'scaleY(' + end.sx / end.sy + ')';
    distance = Math.max(1, document.documentElement.scrollHeight - height);
    if (ready) {
      flight = null;
      current = target;
      window.scrollTo(0, target*distance);
    }
    draw(current);
    positionCard();
    ready = true;
  }

  function draw(p) {
    // At first the four edges approach symmetrically. Later the camera pans
    // left. No second desktop, video frame or scroll-direction state is involved.
    const {width:W, height:H, sx, sy, x:left, y:top} = end;
    const zoom = reduced.matches ? p >= .5 ? 1 : 0 : .15*p + .85*smooth(p);
    const pan = reduced.matches ? zoom : zoom * (.25 + .75 * ramp(0, .86, p));
    const dx = (W*(1-sx)*.5), dy = (H*(1-sy)*.5);
    const tx = dx*zoom + (left-dx)*pan;
    const ty = dy*zoom + (top-dy)*pan;
    group.style.transform = zoom ? `translate3d(${tx}px,${ty}px,0) scale(${interpolate(1,sx,zoom)},${interpolate(1,sy,zoom)})` : 'none';
    const reveal = reduced.matches ? zoom : ramp(.71,.91,p);
    const panel = reduced.matches ? zoom : ramp(.76,.97,p);
    previews.style.opacity = reveal;
    desktop.style.visibility = reveal === 1 ? 'hidden' : 'visible';
    work.style.opacity = panel;
    work.style.transform = panel === 1 ? 'none' : `translate3d(0,${(1-panel)*13}px,0)`;
    background.style.opacity = .68 + .32*ramp(0, .56, zoom);
    const newZone = (reduced.matches ? zoom === 1 : p >= .90) ? 'work' : p < .65 ? 'desk' : 'between';
    if (newZone !== zone) {
      zone = newZone;
      desktop.inert = zone !== 'desk';
      work.inert = zone !== 'work';
      if (zone !== 'desk') closeCard();
    }
  }

  function run(now) {
    frame = 0;
    let focusAfter = null;
    if (flight) {
      const t = clamp((now - flight.start) / flight.duration);
      current = target = interpolate(flight.from,flight.to,smooth(t));
      if (t >= 1) {
        current = target = flight.to;
        // Avoid scrolling the fixed stage underneath an animated camera.
        // Synchronise native scrolling only on arrival or interruption.
        window.scrollTo(0, distance * current);
        focusAfter = target ? rows[active] : $('#view-work');
        flight = null;
      }
    } else {
      const dt = clamp(now - last, 8, 48);
      current += (target - current) * (1 - Math.exp(-dt/54));
      if (reduced.matches || Math.abs(target-current) < .0006) current = target;
    }
    last = now;
    draw(current);
    if (flight || target !== current) request();
    else {
      group.classList.remove('moving');
      focusAfter?.focus({preventScroll:true});
    }
  }
  function request() {
    if (!frame) {
      group.classList.add('moving');
      frame = requestAnimationFrame(run);
    }
  }
  function readScroll() {
    if (flight) return;
    const p = clamp(window.scrollY/distance);
    if (p > .001) intro.finish();
    if (Math.abs(p - target) < .00001) return;
    target = p;
    request();
  }
  function interrupt(event) {
    if (!flight) return;
    let delta = 0;
    if (event.type === 'wheel') {
      if (event.ctrlKey || !event.deltaY) return;
      if (event.cancelable) {
        event.preventDefault();
        const unit = event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? innerHeight : 1;
        delta = event.deltaY * unit;
      }
    }
    flight = null;
    target = clamp(current + delta / distance);
    window.scrollTo(0, distance * target);
    request();
  }
  function go(to, immediate = false) {
    if (immediate || reduced.matches || Math.abs(to-current) < .002) {
      flight = null;
      window.scrollTo(0, distance*to);
      current = target = to;
      draw(to);
      (to ? rows[active] : $('#view-work')).focus({preventScroll:true});
      return;
    }
    flight = {start:performance.now(), from:current, to, duration: Math.max(360, Math.abs(to-current)*1190)};
    request();
  }
  function reset() {
    flight = null;
    current = target = 0;
    window.scrollTo(0,0);
    draw(0);
  }
  window.addEventListener('scroll', readScroll, {passive:true});
  for (const type of ['pointerdown','touchstart','wheel']) window.addEventListener(type,interrupt,{passive:type !== 'wheel'});
  window.addEventListener('keydown', e => {
    if (['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' ','Escape'].includes(e.key)) interrupt(e);
  });
  window.addEventListener('resize',resize);
  resize();
  return {go,reset,resize};
}

// All choreography takes place on the final buttons, headings and artwork.
// Cursor positions come from the laid-out elements, including the dock and guides.
function createIntro() {
  const page = document.documentElement;
  const layer = $('#building'), skip = $('#skip');
  const top = $('.layout'), bottom = $('.bottom');
  let animations = [], running = false, finishTimer;
  const duration = 3150;
  const ease = 'cubic-bezier(.27,.75,.22,1)';
  function finish() {
    if (!running && !page.classList.contains('starting')) return;
    const keyboard = skip.matches(':focus-visible');
    running = false;
    clearTimeout(finishTimer);
    page.classList.remove('starting');
    animations.forEach(a => a.cancel());
    animations.length = 0;
    $$('.cursor').forEach(el => el.remove());
    skip.hidden = layer.hidden = true;
    top.inert = bottom.inert = false;
    if (keyboard) folderButtons[0]?.focus({preventScroll:true});
  }
  function play(replay = false) {
    if (running) finish();
    if (reduced.matches || !Element.prototype.animate) {
      finish();
      if (replay) {
        const tip = $('#notice');
        tip.textContent = '已按系统偏好减少动态效果';
        tip.classList.add('visible');
        setTimeout(() => tip.classList.remove('visible'), 2300);
      }
      return;
    }
    page.classList.add('starting');
    running = true;
    skip.hidden = layer.hidden = false;
    top.inert = bottom.inert = true;
    const W = innerWidth, H = innerHeight;

    const box = el => el.getBoundingClientRect();
    const frame = box($('#frame'));
    const waypoint = (el, fx=.5, fy=.5) => {
      const r = box(el);
      return [r.left + fx*r.width, r.top + fy*r.height];
    };
    const plan = [
      {id: 'type', color:'#1969ee', label:'排版', keys:[[0,-28,H*.24,0],[130,12,H*.28],[500,frame.x,H*.28]]},
      {id: 'shape', color:'#eb592d', label:'标签', keys:[[0,W*.68,-30,0],[145,W*.68,12],[475,W*.68,frame.top]]},
      {id: 'files', color:'#7b4fe0', label:'文件', keys:[[440,W+20,H*.57,0],[685,W*.77,H*.63]]}
    ];
    const [type, shape, files] = plan;
    function animate(el, frames, delay, time, easing = ease) {
      const a = el.animate(frames, {delay,duration:time,easing,fill:'both'});
      animations.push(a);
      return a;
    }
    function place(owner, el, start, t, dx, dy, fx, fy) {
      const [x,y] = waypoint(el,fx,fy);
      owner.keys.push([start-55,x+dx,y+dy], [start,x+dx,y+dy,1,.85], [start+t,x,y,1,.95],[start+t+50,x,y]);
      animate(el,[
        {opacity:0,transform:`translate(${dx}px,${dy}px)`},
        {opacity:1,transform:`translate(${dx*.8}px,${dy*.8}px)`,offset:.2},
        {opacity:1,transform:'translate(0,0)'}
      ],start,t);
    }
    function guide(el, dir, to, start, stop) {
      const end = 'translate'+dir+'('+to+'px)';
      animate(el,[{transform:'translate'+dir+'(12px)',opacity:0},
        {transform:end,opacity:.85,offset:.36},{transform:end,opacity:.85,offset:.81},
        {transform:end,opacity:0}], start, (stop-start)/.36,'linear');
    }
    guide($('#vertical'),'X',frame.left,130,500);
    guide($('#horizontal'),'Y',frame.top,145,475);
    place(type,$('#name'),735,435,-frame.width*.31,38,.68,.44);
    animate($('#frame'),[{opacity:0,transform:'scale(.98)'},{opacity:1,transform:'none'}],1060,195);
    place(type,$('#role'),1430,295,54,24,.75,.65);
    place(shape,$('#hello'),865,370,-35,-42,.6,.28);
    place(shape,$('#signature'),1590,325,63,-29,.6,.63);

    folderButtons.forEach((folder,i)=>place(files,folder,990+355*i,234,43,-35,.68,.35));
    place(type,$('#visit'),2010,285,-62,21,.7,.42);
    animate($('#dock'),[{opacity:0},{opacity:1}],2150,240);
    const buttons = $$('.app');
    // Set the dock group down together, then drag the app buttons into their slots.
    buttons.forEach((button,i) => {
      const t = 2240+80*i;
      const [x,y] = waypoint(button,.57,.45);
      animate(button,[{opacity:0,transform:'translateY(-32px)'},{opacity:1,transform:'translateY(0px)'}],t,220);
      if (i===0) files.keys.push([t,x,y-32,1,.9]);
      files.keys.push([t+170,x,y]);
    });
    animate($('.scroll-tip'),[{opacity:0},{opacity:1}],2870,270);
    type.keys.push([2460,W*.32,H*.74],[2730,W*.22,H*.78,0]);
    shape.keys.push([2180,W*.76,H*.3],[2470,W*.84,H*.21,0]);
    files.keys.push([2820,W*.65,H*.92],[duration,W*.72,H+40,0]);
    for (const {color,label,keys} of plan) {
      const el = document.createElement('span');
      el.className = 'cursor';
      el.innerHTML = `<svg viewBox="0 0 26 30"><path d="M2 2 24 18 13 19.5 6.5 28Z" fill="${color}" stroke="white" stroke-width="2.1" stroke-linejoin="round"/></svg><b style="background:${color}">${label}</b>`;
      layer.append(el);
      animate(el, keys.map(([time,x,y,opacity=1,scale=1])=>({
        offset:time/duration, opacity, transform:`translate(${x-2}px,${y-2}px) scale(${scale})`,
        easing: time < 500 ? 'linear' : ease
      })),0,duration,'linear');
    }
    finishTimer = setTimeout(finish,duration+32);
    if (replay) skip.focus({preventScroll:true});
  }
  window.addEventListener('resize',()=>{ if (running) finish(); });
  return {play,finish};
}
