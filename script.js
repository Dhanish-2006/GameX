document.addEventListener('DOMContentLoaded', () => {

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const scrollBehavior = reduceMotion ? 'auto' : 'smooth';

    /* ----------------------------------------------------------
       Scroll progress bar, header state, back-to-top, scroll spy
    ---------------------------------------------------------- */
    const header = document.getElementById('header');
    const progress = document.getElementById('scrollProgress');
    const toTop = document.getElementById('toTop');
    const navLinks = Array.from(document.querySelectorAll('.navbar a'));
    const spySections = [
        { id: 'about', link: '#about' },
        { id: 'categories', link: '#categories' },
        { id: 'games', link: '#games' },
        { id: 'featured', link: '#' }
    ];

    function onScroll() {
        const y = window.scrollY;

        if (header) {
            header.classList.toggle('scrolled', y > 100);
        }

        if (progress) {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            const ratio = max > 0 ? Math.min(y / max, 1) : 0;
            progress.style.transform = `scaleX(${ratio})`;
        }

        if (toTop) {
            toTop.classList.toggle('show', y > 500);
        }

        let current = '#';
        for (const s of spySections) {
            const el = document.getElementById(s.id);
            if (el && el.getBoundingClientRect().top <= 160) {
                current = s.link;
                break;
            }
        }
        navLinks.forEach(a => {
            a.classList.toggle('active', a.getAttribute('href') === current);
        });
    }

    let ticking = false;
    window.addEventListener('scroll', () => {
        if (!ticking) {
            ticking = true;
            requestAnimationFrame(() => {
                onScroll();
                ticking = false;
            });
        }
    }, { passive: true });
    onScroll();

    if (toTop) {
        toTop.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: scrollBehavior });
        });
    }

    /* ----------------------------------------------------------
       Smooth anchor links (and fix "Home" link)
    ---------------------------------------------------------- */
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const href = this.getAttribute('href');
            if (!href || href === '#') {
                window.scrollTo({ top: 0, behavior: scrollBehavior });
                return;
            }
            const target = document.querySelector(href);
            if (target) {
                target.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
            }
        });
    });

    /* ----------------------------------------------------------
       Reveal on scroll with a stagger wave
    ---------------------------------------------------------- */
    const revealEls = Array.from(document.querySelectorAll('.reveal'));

    revealEls.forEach(el => {
        const siblings = Array.from(el.parentElement.children).filter(c => c.classList.contains('reveal'));
        const idx = siblings.indexOf(el);
        const delay = Math.min(idx, 7) * 70;
        el.style.setProperty('--d', delay + 'ms');
    });

    if ('IntersectionObserver' in window && !reduceMotion) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('active');
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.12,
            rootMargin: '0px 0px -40px 0px'
        });

        revealEls.forEach(el => observer.observe(el));
    } else {
        revealEls.forEach(el => el.classList.add('active'));
    }

    /* ----------------------------------------------------------
       Count-up numbers
    ---------------------------------------------------------- */
    function animateCount(el) {
        if (el.dataset.counted) return;
        const raw = el.textContent.trim();
        const match = raw.match(/^(\d+)(.*)$/);
        if (!match) return;
        el.dataset.counted = '1';

        const target = parseInt(match[1], 10);
        const suffix = match[2];
        if (reduceMotion || target === 0) return;

        const duration = 1400;
        const start = performance.now();

        function step(now) {
            const p = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = Math.round(target * eased) + suffix;
            if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }

    document.querySelectorAll('.featured-stats strong').forEach((el, i) => {
        setTimeout(() => animateCount(el), 500 + i * 150);
    });

    const aboutFeatures = document.querySelector('.about-features');
    if (aboutFeatures && 'IntersectionObserver' in window) {
        const countObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    aboutFeatures.querySelectorAll('strong').forEach(animateCount);
                    countObserver.disconnect();
                }
            });
        }, { threshold: 0.4 });
        countObserver.observe(aboutFeatures);
    }

    /* ----------------------------------------------------------
       Search + category filter
    ---------------------------------------------------------- */
    const searchBtn = document.getElementById('searchBtn');
    const searchSection = document.getElementById('searchSection');
    const searchInput = document.getElementById('searchInput');
    const gameCards = Array.from(document.querySelectorAll('#gamesGrid .game-card'));
    const categoryCards = Array.from(document.querySelectorAll('.category-card'));
    const noResults = document.getElementById('noResults');
    const filterChip = document.getElementById('filterChip');
    const filterName = document.getElementById('filterName');
    const resultCount = document.getElementById('resultCount');

   const categoryMap = {
    arcade: ['arcade'],
    racing: ['racing', '3d'],
    action: ['action', 'survival', 'horror'],
    puzzle: ['puzzle', 'brain', 'strategy']
};

    let activeCategory = null;
    let searchText = '';

    function applyFilters() {
        let visible = 0;

        gameCards.forEach(card => {
            const name = card.querySelector('h3').textContent.toLowerCase();
            const desc = card.querySelector('p').textContent.toLowerCase();
            const tagEl = card.querySelector('.game-tag');
            const tag = tagEl ? tagEl.textContent.trim().toLowerCase() : '';

            const matchSearch = !searchText || name.includes(searchText) || desc.includes(searchText) || tag.includes(searchText);
            const dataCategory = (card.dataset.category || '').toLowerCase();

            const tagCategories = tag.split(/[•,|]/).map(item => item.trim());

            const matchCategory = !activeCategory ||
                dataCategory === activeCategory ||
                categoryMap[activeCategory].some(category =>
                tagCategories.includes(category) ||
               dataCategory.includes(category)
           );
            const show = matchSearch && matchCategory;

            card.style.display = show ? '' : 'none';
            if (show) visible++;
        });

        if (noResults) noResults.hidden = visible !== 0;
        if (filterChip) filterChip.hidden = !activeCategory;
        if (filterName && activeCategory) {
            filterName.textContent = activeCategory.charAt(0).toUpperCase() + activeCategory.slice(1);
        }
        if (resultCount) {
            resultCount.textContent = (searchText || activeCategory)
                ? `Showing ${visible} game${visible === 1 ? '' : 's'}`
                : '';
        }
    }

    if (searchBtn && searchSection) {
        searchBtn.addEventListener('click', () => {
            const open = searchSection.classList.toggle('show');
            searchBtn.classList.toggle('is-active', open);
            searchBtn.setAttribute('aria-expanded', open);

            if (open) {
                setTimeout(() => searchInput && searchInput.focus(), 320);
            } else {
                searchText = '';
                if (searchInput) searchInput.value = '';
                applyFilters();
            }
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', () => {
            searchText = searchInput.value.toLowerCase().trim();
            applyFilters();
        });

        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                searchInput.value = '';
                searchText = '';
                applyFilters();
                searchInput.blur();
            }
        });
    }

    function clearFilters() {
        activeCategory = null;
        searchText = '';
        if (searchInput) searchInput.value = '';
        categoryCards.forEach(c => c.classList.remove('is-active'));
        applyFilters();
    }

    categoryCards.forEach(card => {
        const select = () => {
            activeCategory = card.dataset.filter;
            categoryCards.forEach(c => c.classList.toggle('is-active', c === card));
            applyFilters();
            const gamesSection = document.getElementById('originalGames');
            if (gamesSection) gamesSection.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
        };

        card.addEventListener('click', select);
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                select();
            }
        });
    });

    const clearFilterBtn = document.getElementById('clearFilter');
    if (clearFilterBtn) clearFilterBtn.addEventListener('click', clearFilters);

    const viewAllBtn = document.getElementById('viewAllBtn');
    if (viewAllBtn) {
        viewAllBtn.addEventListener('click', () => {
            clearFilters();
            const gamesSection = document.getElementById('games');
            if (gamesSection) gamesSection.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
        });
    }

    /* ----------------------------------------------------------
       Theme toggle
    ---------------------------------------------------------- */
    const themeBtn = document.getElementById('themeBtn');

    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            document.body.classList.toggle('light-mode');

            if (document.body.classList.contains('light-mode')) {
                themeBtn.textContent = '☀️';
                localStorage.setItem('gamex-theme', 'light');
            } else {
                themeBtn.textContent = '🌙';
                localStorage.setItem('gamex-theme', 'dark');
            }
        });

        const savedTheme = localStorage.getItem('gamex-theme');
        if (savedTheme === 'light') {
            document.body.classList.add('light-mode');
            themeBtn.textContent = '☀️';
        }
    }

    /* ----------------------------------------------------------
       Explore button + mobile menu
    ---------------------------------------------------------- */
    const exploreBtn = document.getElementById('exploreBtn');
    if (exploreBtn) {
        exploreBtn.addEventListener('click', () => {
            const gamesSection = document.getElementById('games');
            if (gamesSection) gamesSection.scrollIntoView({ behavior: scrollBehavior });
        });
    }

    const menuBtn = document.getElementById('menuBtn');
    const navbar = document.getElementById('navbar');

    if (menuBtn && navbar) {
        menuBtn.addEventListener('click', () => {
            navbar.classList.toggle('show');
            menuBtn.textContent = navbar.classList.contains('show') ? '✕' : '☰';
        });

        navbar.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                navbar.classList.remove('show');
                menuBtn.textContent = '☰';
            });
        });
    }

    /* ----------------------------------------------------------
       Hero: parallax on mouse move + cursor glow
    ---------------------------------------------------------- */
    const featured = document.getElementById('featured');
    const heroArt = document.getElementById('heroArt');

    if (featured && finePointer && !reduceMotion) {
        featured.addEventListener('mousemove', (e) => {
            const rect = featured.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width - 0.5;
            const y = (e.clientY - rect.top) / rect.height - 0.5;

            featured.style.setProperty('--gx', ((x + 0.5) * 100).toFixed(1) + '%');
            featured.style.setProperty('--gy', ((y + 0.5) * 100).toFixed(1) + '%');

            if (heroArt) {
                heroArt.style.transform = `translate3d(${(-x * 18).toFixed(2)}px, ${(-y * 14).toFixed(2)}px, 0)`;
            }
        });

        featured.addEventListener('mouseleave', () => {
            if (heroArt) heroArt.style.transform = '';
        });
    }

    /* ----------------------------------------------------------
       Cards: 3D tilt + cursor spotlight
    ---------------------------------------------------------- */
    const tiltCards = Array.from(document.querySelectorAll('.game-card, .trend-card, .category-card'));

    if (finePointer && !reduceMotion) {
        const maxTilt = 6;

        tiltCards.forEach(card => {
            let raf = null;

            card.addEventListener('pointerenter', () => {
                card.classList.add('is-tilting');
            });

            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const px = e.clientX - rect.left;
                const py = e.clientY - rect.top;

                card.style.setProperty('--mx', px + 'px');
                card.style.setProperty('--my', py + 'px');

                const rx = ((py / rect.height) - 0.5) * -maxTilt * 2;
                const ry = ((px / rect.width) - 0.5) * maxTilt * 2;

                if (raf) cancelAnimationFrame(raf);
                raf = requestAnimationFrame(() => {
                    card.style.setProperty('--rx', rx.toFixed(2) + 'deg');
                    card.style.setProperty('--ry', ry.toFixed(2) + 'deg');
                });
            });

            card.addEventListener('pointerleave', () => {
                if (raf) cancelAnimationFrame(raf);
                card.classList.remove('is-tilting');
                card.style.setProperty('--rx', '0deg');
                card.style.setProperty('--ry', '0deg');
            });
        });
    }

    /* ----------------------------------------------------------
       Button ripple
    ---------------------------------------------------------- */
    if (!reduceMotion) {
        document.querySelectorAll('.play-btn, .featured-play, .featured-explore').forEach(btn => {
            btn.addEventListener('pointerdown', (e) => {
                const rect = btn.getBoundingClientRect();
                const size = Math.max(rect.width, rect.height) * 2;

                const ripple = document.createElement('span');
                ripple.className = 'ripple';
                ripple.style.width = size + 'px';
                ripple.style.height = size + 'px';
                ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
                ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';

                btn.appendChild(ripple);
                ripple.addEventListener('animationend', () => ripple.remove());
            });
        });
    }

    /* ----------------------------------------------------------
       Hero particles canvas
    ---------------------------------------------------------- */
    const canvas = document.getElementById('heroParticles');

    if (canvas && !reduceMotion && canvas.getContext) {
        const ctx = canvas.getContext('2d');
        const hero = canvas.parentElement;
        const DPR = Math.min(window.devicePixelRatio || 1, 2);

        let w = 0;
        let h = 0;
        let dots = [];
        let running = false;
        let visible = true;
        let rafId = null;

        function resize() {
            const rect = hero.getBoundingClientRect();
            w = rect.width;
            h = rect.height;
            canvas.width = Math.max(1, w * DPR);
            canvas.height = Math.max(1, h * DPR);
            ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

            const count = Math.min(46, Math.floor(w / 26));
            dots = Array.from({ length: count }, () => ({
                x: Math.random() * w,
                y: Math.random() * h,
                r: Math.random() * 1.8 + 0.6,
                vx: (Math.random() - 0.5) * 0.25,
                vy: (Math.random() - 0.5) * 0.25,
                a: Math.random() * 0.5 + 0.25
            }));
        }

        function drawFrame() {
            ctx.clearRect(0, 0, w, h);

            for (let i = 0; i < dots.length; i++) {
                const d = dots[i];
                d.x += d.vx;
                d.y += d.vy;

                if (d.x < -10) d.x = w + 10;
                else if (d.x > w + 10) d.x = -10;
                if (d.y < -10) d.y = h + 10;
                else if (d.y > h + 10) d.y = -10;

                ctx.beginPath();
                ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(0, 229, 255, ${d.a})`;
                ctx.fill();

                for (let j = i + 1; j < dots.length; j++) {
                    const o = dots[j];
                    const dx = d.x - o.x;
                    const dy = d.y - o.y;
                    const dist = Math.hypot(dx, dy);

                    if (dist < 110) {
                        ctx.beginPath();
                        ctx.moveTo(d.x, d.y);
                        ctx.lineTo(o.x, o.y);
                        ctx.strokeStyle = `rgba(0, 229, 255, ${(0.14 * (1 - dist / 110)).toFixed(3)})`;
                        ctx.lineWidth = 1;
                        ctx.stroke();
                    }
                }
            }
        }

        function loop() {
            if (!visible) {
                running = false;
                rafId = null;
                return;
            }
            drawFrame();
            rafId = requestAnimationFrame(loop);
        }

        function start() {
            if (!running) {
                running = true;
                rafId = requestAnimationFrame(loop);
            }
        }

        function stop() {
            running = false;
            if (rafId) cancelAnimationFrame(rafId);
            rafId = null;
        }

        resize();
        start();

        window.addEventListener('resize', () => {
            resize();
            if (!running && visible) start();
        });

        if ('IntersectionObserver' in window) {
            new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    visible = entry.isIntersecting;
                    if (visible) start();
                    else stop();
                });
            }, { threshold: 0.05 }).observe(hero);
        }
    }

});
