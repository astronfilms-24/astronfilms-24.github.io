/* ASTRON FILMS */
(function () {
    'use strict';

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Discourage casual saving of artwork (right-click and drag on images only)
    document.addEventListener('contextmenu', function (e) {
        if (e.target.closest('img, video, .frame, .yt-frame')) e.preventDefault();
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
    var frames = Array.prototype.slice.call(document.querySelectorAll('.frame'));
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
    var scriptURL = 'https://script.google.com/macros/s/AKfycbylaVk0t-G8ONYTOTFDXBtnFGuIiE-Q494C1tGXvxVA-v-ccxsHH97DjRgKrQ4DGzlm/exec';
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
