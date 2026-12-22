/* ASTRON FILMS */
(function () {
    'use strict';

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Discourage casual saving of artwork (right-click and drag on images only)
    document.addEventListener('contextmenu', function (e) {
        if (e.target.closest('img, video, .frame, .strip-frame, .yt-frame')) e.preventDefault();
    });
    document.addEventListener('dragstart', function (e) {
        if (e.target.closest('img, video')) e.preventDefault();
    });

    // Navbar background on scroll
    var navbar = document.getElementById('navbar');
    function onScroll() { navbar.classList.toggle('scrolled', window.scrollY > 40); }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Mobile menu
    var hamburger = document.getElementById('hamburger');
    var navMenu = document.getElementById('navMenu');
    function setMenu(open) {
        hamburger.classList.toggle('active', open);
        navMenu.classList.toggle('open', open);
        hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
        hamburger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        document.body.style.overflow = open ? 'hidden' : '';
    }
    hamburger.addEventListener('click', function () { setMenu(!navMenu.classList.contains('open')); });
    navMenu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

    // Hero video: pause when reduced motion is on
    var heroVideo = document.querySelector('.hero-video');
    function syncHero() {
        if (!heroVideo) return;
        if (reduceMotion.matches) { heroVideo.pause(); }
        else { var p = heroVideo.play(); if (p && p.catch) p.catch(function () {}); }
    }
    syncHero();
    if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', syncHero);

    // Reveal on scroll
    var reveals = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window && !reduceMotion.matches) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        reveals.forEach(function (el) { io.observe(el); });
    } else {
        reveals.forEach(function (el) { el.classList.add('in'); });
    }

    // YouTube: load the player only when clicked (keeps the page fast)
    document.querySelectorAll('.yt-frame').forEach(function (frame) {
        function load() {
            if (frame.querySelector('iframe')) return;
            var id = frame.getAttribute('data-yt');
            var iframe = document.createElement('iframe');
            iframe.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&modestbranding=1&playsinline=1';
            iframe.title = frame.getAttribute('data-title') || 'Astron Films video';
            iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
            iframe.allowFullscreen = true;
            frame.appendChild(iframe);
            var btn = frame.querySelector('.yt-play');
            if (btn) btn.remove();
            if (heroVideo) heroVideo.pause();
        }
        frame.addEventListener('click', load);
    });

    // Lightbox for frames
    var frames = Array.prototype.slice.call(document.querySelectorAll('.frame, .strip-frame'));
    var lb = document.getElementById('lightbox');
    var lbImg = document.getElementById('lbImg');
    var current = 0;
    var lastFocus = null;
    function show(i) {
        current = (i + frames.length) % frames.length;
        var f = frames[current];
        lbImg.src = f.getAttribute('data-full');
        lbImg.alt = f.querySelector('img').alt;
    }
    function openLb(i) {
        lastFocus = document.activeElement;
        show(i);
        lb.hidden = false;
        document.body.style.overflow = 'hidden';
        document.getElementById('lbClose').focus();
    }
    function closeLb() {
        lb.hidden = true;
        lbImg.src = '';
        document.body.style.overflow = '';
        if (lastFocus) lastFocus.focus();
    }
    if (lb) {
    frames.forEach(function (f, i) { f.addEventListener('click', function () { openLb(i); }); });
    document.getElementById('lbClose').addEventListener('click', closeLb);
    document.getElementById('lbPrev').addEventListener('click', function () { show(current - 1); });
    document.getElementById('lbNext').addEventListener('click', function () { show(current + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', function (e) {
        if (lb.hidden) return;
        if (e.key === 'Escape') closeLb();
        if (e.key === 'ArrowLeft') show(current - 1);
        if (e.key === 'ArrowRight') show(current + 1);
    });
    }

    // Forms: enquiry and careers (sent to the Google Apps Script)
    var scriptURL = 'https://script.google.com/macros/s/AKfycbwZnEVqkoosg3neIbo2v0nYbUbB6_RhAhbkNxboK7Qj5J7_zGiv9BDoBtyqWEpdcmDl/exec';
    document.querySelectorAll('.js-form').forEach(function (form) {
        var statusEl = form.querySelector('.form-status');
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var btn = form.querySelector('button[type="submit"]');
            var label = btn.textContent;
            // Spam trap: real visitors never fill the hidden field
            var trap = form.querySelector('input[name="website"]');
            if (trap && trap.value) { form.reset(); statusEl.className = 'form-status ok'; statusEl.textContent = 'Thank you.'; return; }

            var data = new FormData(form);
            data.delete('website');
            var extras = [];
            form.querySelectorAll('[data-extra]').forEach(function (f) {
                if (f.value) extras.push(f.getAttribute('data-extra') + ': ' + f.value);
            });
            extras.push('Form: ' + (form.getAttribute('data-kind') || 'Enquiry'));
            data.set('message', (data.get('message') || '') + '\n\n' + extras.join('\n'));
            if (!data.get('phone')) data.set('phone', 'Not given');

            btn.disabled = true;
            btn.textContent = 'Sending...';
            statusEl.className = 'form-status';
            statusEl.textContent = '';
            fetch(scriptURL, { method: 'POST', body: data, mode: 'no-cors' })
                .then(function () {
                    statusEl.className = 'form-status ok';
                    statusEl.textContent = form.getAttribute('data-kind') === 'Careers'
                        ? 'Thank you. Your application has been received.'
                        : 'Thank you. Your enquiry has been received, and we will be in touch.';
                    form.reset();
                })
                .catch(function () {
                    statusEl.textContent = 'Something went wrong. Please try again in a moment.';
                })
                .then(function () { btn.disabled = false; btn.textContent = label; });
        });
    });
})();

/* ---------- Video modal ---------- */
(function(){
  const m=document.getElementById('vmodal'); if(!m) return;
  const box=m.querySelector('.vmodal-frame'); let last=null;
  function open(id,title,vert){ last=document.activeElement; box.classList.toggle('is-vertical',!!vert);
    box.innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0&modestbranding=1&playsinline=1" title="'+(title||'Film')+'" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    m.hidden=false; document.body.style.overflow='hidden'; m.querySelector('.vmodal-close').focus(); }
  function close(){ box.innerHTML=''; m.hidden=true; document.body.style.overflow=''; if(last) last.focus(); }
  function openMp4(src,title){ last=document.activeElement; box.classList.remove('is-vertical');
    box.innerHTML='<video src="'+src+'" controls autoplay playsinline title="'+(title||'Film')+'" style="width:100%;height:100%;background:#000"></video>';
    m.hidden=false; document.body.style.overflow='hidden'; m.querySelector('.vmodal-close').focus(); }
  document.addEventListener('click',e=>{ const b=e.target.closest('button[data-yt],button[data-mp4]'); if(!b) return; e.preventDefault(); if(b.dataset.mp4) openMp4(b.dataset.mp4,b.dataset.title); else open(b.dataset.yt,b.dataset.title,b.dataset.vertical); });
  m.addEventListener('click',e=>{ if(e.target===m||e.target.closest('.vmodal-close')) close(); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&!m.hidden) close(); });
})();

/* ---------- Project index hover previews ---------- */
(function(){
  const sec=document.querySelector('.pindex'); if(!sec) return;
  const vid=sec.querySelector('.pi-stage video'), img=sec.querySelector('.pi-stage img'), cur=sec.querySelector('.pi-cursor');
  const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
  sec.querySelectorAll('.pi-row').forEach(r=>{
    r.addEventListener('mouseenter',()=>{ if(!fine) return;
      sec.querySelectorAll('.pi-row').forEach(x=>x.classList.remove('is-active')); r.classList.add('is-active'); sec.classList.add('is-previewing');
      if(r.dataset.video){ img.style.display='none'; vid.style.display='block'; vid.poster=r.dataset.poster; if(vid.getAttribute('src')!==r.dataset.video){vid.src=r.dataset.video;} vid.play().catch(()=>{}); }
      else { vid.pause(); vid.style.display='none'; img.src=r.dataset.poster; img.style.display='block'; }
      cur.textContent=r.dataset.video?'Play':'Soon'; cur.classList.add('on');
    });
  });
  sec.querySelector('.pi-list').addEventListener('mouseleave',()=>{ sec.classList.remove('is-previewing'); sec.querySelectorAll('.pi-row').forEach(x=>x.classList.remove('is-active')); vid.pause(); cur.classList.remove('on'); });
  if(fine) addEventListener('mousemove',e=>{ cur.style.left=e.clientX+'px'; cur.style.top=e.clientY+'px'; },{passive:true});
})();

/* ---------- Draggable filmstrip ---------- */
(function(){
  const t=document.querySelector('.strip-track'); if(!t) return;
  let down=false,x0=0,s0=0,moved=0;
  t.addEventListener('pointerdown',e=>{ if(e.pointerType!=='mouse') return; down=true; moved=0; x0=e.clientX; s0=t.scrollLeft; });
  addEventListener('pointermove',e=>{ if(!down) return; const dx=e.clientX-x0; moved=Math.max(moved,Math.abs(dx)); if(moved>5) t.classList.add('dragging'); t.scrollLeft=s0-dx; });
  addEventListener('pointerup',()=>{ if(!down) return; down=false; setTimeout(()=>t.classList.remove('dragging'),0); });
  t.addEventListener('wheel',e=>{ if(Math.abs(e.deltaY)>Math.abs(e.deltaX)&&e.shiftKey){ t.scrollLeft+=e.deltaY; e.preventDefault(); } },{passive:false});
  t.addEventListener('keydown',e=>{ if(e.key==='ArrowRight'){t.scrollBy({left:400,behavior:'smooth'});} if(e.key==='ArrowLeft'){t.scrollBy({left:-400,behavior:'smooth'});} });
})();

/* Viewfinder timecode */
(function(){const el=document.querySelector('[data-tc]');if(!el)return;const t0=performance.now();
function p(n){return String(n).padStart(2,'0')}
(function tick(){const f=Math.floor((performance.now()-t0)/1000*24);el.textContent=p(Math.floor(f/86400))+':'+p(Math.floor(f/1440)%60)+':'+p(Math.floor(f/24)%60)+':'+p(f%24);requestAnimationFrame(tick)})();})();

/* Media protection: discourage saving images and videos (desktop + mobile) */
(function(){
  var isMedia=function(el){return el&&el.closest&&el.closest('img,video,picture,.pi-stage,.strip-frame,.lb-img,.keyart-poster,.svc-card,.trust-card,.founder-photo,.hero,.page-hero');};
  document.addEventListener('contextmenu',function(e){if(isMedia(e.target)){e.preventDefault();}},{capture:true});
  document.addEventListener('dragstart',function(e){if(isMedia(e.target)){e.preventDefault();}},{capture:true});
  var lock=function(v){v.setAttribute('controlslist','nodownload noplaybackrate noremoteplayback');v.setAttribute('disablepictureinpicture','');v.setAttribute('disableremoteplayback','');v.disablePictureInPicture=true;};
  document.querySelectorAll('video').forEach(lock);
  new MutationObserver(function(m){m.forEach(function(r){r.addedNodes.forEach(function(n){if(n.tagName==='VIDEO')lock(n);else if(n.querySelectorAll)n.querySelectorAll('video').forEach(lock);});});}).observe(document.documentElement,{childList:true,subtree:true});
  document.addEventListener('keydown',function(e){var k=(e.key||'').toLowerCase();if((e.ctrlKey||e.metaKey)&&(k==='s'||(k==='u'&&!e.shiftKey))){e.preventDefault();}});
})();
