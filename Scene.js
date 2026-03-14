/* ================================================================
   DINO RUNNER — scene.js
   Motor de cenário parallax multicamada.

   Camadas (fundo → frente):
     0. Céu  — gradiente dinâmico dia/noite
     1. Astros — sol (dia) / lua + estrelas (noite)
     2. Montanhas distantes — parallax lento
     3. Montanhas próximas — parallax médio
     4. Nuvens — parallax suave
     5. Chão   — faixa de terra + trilha pixelada
     6. Dust   — partículas dos pés do dino

   API pública:
     Scene.init()          — chama 1x após DOM pronto
     Scene.setNight(bool)  — muda céu suavemente
     Scene.setSpeed(n)     — ajusta velocidade das camadas
     Scene.flash()         — efeito de velocidade
     Scene.spawnDust()     — poeira ao aterrissar
     Scene.pause(bool)     — congela animação
================================================================ */

const Scene = (() => {

    /* ── ESTADO ── */
    let W = 0, H = 0;
    let bgCtx, gCtx;
    let raf = null;
    let paused = false;
    let night = false;
    let speed = 1;          // multiplicador (sobe com speedLevel)
    let t = 0;              // tempo global (frames)

    /* ── TRANSIÇÃO DIA/NOITE ── */
    let nightBlend = 0;     // 0=dia, 1=noite — interpola suavemente

    /* ══════════════════════════
       PALETAS
    ══════════════════════════ */
    const SKY_DAY   = { top:'#87ceeb', bot:'#ddeeff' };
    const SKY_NIGHT = { top:'#04040e', bot:'#0a0820' };
    const SUN_COL   = '#fff8c0';
    const MOON_COL  = '#e8e0d4';

    /* ══════════════════════════
       ELEMENTOS DO CENÁRIO
    ══════════════════════════ */

    /* Estrelas */
    const STARS = Array.from({ length: 110 }, () => ({
        x: Math.random(),       // fração de W
        y: Math.random() * .72, // fração de H
        r: .5 + Math.random() * 1.5,
        twinkle: Math.random() * Math.PI * 2,
        speed: .04 + Math.random() * .06,
    }));

    /* Nuvens (parallax 0.18× speed) */
    const CLOUDS = Array.from({ length: 7 }, (_, i) => ({
        x: (i / 7) * 1.4,   // fração de W (pode estar fora)
        y: .08 + Math.random() * .28,
        w: .12 + Math.random() * .14,
        h: .06 + Math.random() * .07,
        speed: .00006 + Math.random() * .00005,
        puffs: Math.floor(3 + Math.random() * 3),
    }));

    /* Montanhas distantes (parallax 0.06×) */
    const MOUNTS_FAR = buildMountains(12, .28, .52, 0.0012);

    /* Montanhas próximas (parallax 0.14×) */
    const MOUNTS_NEAR = buildMountains(8, .18, .72, 0.004);

    /* Pedras / detalhes do chão */
    const GROUND_DETAILS = Array.from({ length: 18 }, () => ({
        x: Math.random(),
        type: Math.random() < .5 ? 'rock' : 'line',
        size: 2 + Math.random() * 4,
    }));

    /* ══════════════════════════
       HELPERS
    ══════════════════════════ */
    function buildMountains(count, hMin, hMax, spd) {
        const peaks = [];
        let x = 0;
        for (let i = 0; i < count * 2; i++) {
            const w = .12 + Math.random() * .18;
            const h = hMin + Math.random() * (hMax - hMin);
            peaks.push({ x, w, h });
            x += w * .65;
        }
        return { peaks, spd, offset: 0 };
    }

    function lerpColor(c1, c2, t) {
        const p = (hex) => [
            parseInt(hex.slice(1,3),16),
            parseInt(hex.slice(3,5),16),
            parseInt(hex.slice(5,7),16),
        ];
        const [r1,g1,b1] = p(c1);
        const [r2,g2,b2] = p(c2);
        return `rgb(${Math.round(r1+(r2-r1)*t)},${Math.round(g1+(g2-g1)*t)},${Math.round(b1+(b2-b1)*t)})`;
    }

    function lerp(a, b, t) { return a + (b - a) * t; }

    /* ══════════════════════════
       RESIZE
    ══════════════════════════ */
    function resize() {
        const wrap = document.getElementById('scene-wrap');
        if (!wrap) return;
        W = wrap.offsetWidth;
        H = wrap.offsetHeight;

        [bgCtx, gCtx].forEach((ctx, i) => {
            if (!ctx) return;
            ctx.canvas.width  = W;
            ctx.canvas.height = H;
        });
    }

    /* ══════════════════════════
       DRAW BACKGROUND CANVAS
       (sky, stars, sun/moon, mountains, clouds)
    ══════════════════════════ */
    function drawBg() {
        const c = bgCtx;
        c.clearRect(0, 0, W, H);

        /* — Sky gradient — */
        const skyTop = lerpColor(SKY_DAY.top, SKY_NIGHT.top, nightBlend);
        const skyBot = lerpColor(SKY_DAY.bot, SKY_NIGHT.bot, nightBlend);
        const grad = c.createLinearGradient(0, 0, 0, H * .78);
        grad.addColorStop(0, skyTop);
        grad.addColorStop(1, skyBot);
        c.fillStyle = grad;
        c.fillRect(0, 0, W, H * .78);

        /* — Stars — */
        if (nightBlend > 0.05) {
            STARS.forEach(s => {
                const alpha = nightBlend * (.6 + .4 * Math.sin(t * s.speed + s.twinkle));
                c.beginPath();
                c.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
                c.fillStyle = `rgba(255,255,240,${alpha})`;
                c.fill();
            });
        }

        /* — Sun — */
        if (nightBlend < .95) {
            const alpha = 1 - nightBlend;
            const sunY = H * .18 + Math.sin(t * .003) * H * .03;
            const sunX = W * .82;
            // Glow
            const glow = c.createRadialGradient(sunX, sunY, 4, sunX, sunY, W*.08);
            glow.addColorStop(0, `rgba(255,248,160,${alpha*.6})`);
            glow.addColorStop(1, 'rgba(255,248,160,0)');
            c.fillStyle = glow;
            c.fillRect(sunX - W*.08, sunY - W*.08, W*.16, W*.16);
            // Core
            c.beginPath();
            c.arc(sunX, sunY, clamp(W*.028, 10, 30), 0, Math.PI * 2);
            c.fillStyle = `rgba(255,248,180,${alpha})`;
            c.fill();
        }

        /* — Moon — */
        if (nightBlend > .05) {
            const alpha = nightBlend;
            const moonY = H * .15 + Math.sin(t * .002) * H * .02;
            const moonX = W * .78;
            // Glow
            const glow = c.createRadialGradient(moonX, moonY, 4, moonX, moonY, W*.065);
            glow.addColorStop(0, `rgba(220,210,255,${alpha*.4})`);
            glow.addColorStop(1, 'rgba(180,160,255,0)');
            c.fillStyle = glow;
            c.fillRect(moonX - W*.07, moonY - W*.07, W*.14, W*.14);
            // Moon disc
            c.beginPath();
            c.arc(moonX, moonY, clamp(W*.022, 8, 24), 0, Math.PI * 2);
            c.fillStyle = `rgba(228,220,200,${alpha})`;
            c.fill();
            // Crescent shadow
            c.beginPath();
            c.arc(moonX + W*.008, moonY - H*.008, clamp(W*.018, 6, 20), 0, Math.PI * 2);
            c.fillStyle = lerpColor(SKY_NIGHT.top, '#0d0d2a', nightBlend * .8);
            c.globalAlpha = alpha;
            c.fill();
            c.globalAlpha = 1;
        }

        /* — Distant mountains — */
        drawMountainLayer(
            c,
            MOUNTS_FAR,
            nightBlend < .5
                ? lerpColor('#b8d4e8','#c8d8ea', 0)
                : lerpColor('#1a1a3a','#222244', nightBlend),
            nightBlend < .5
                ? lerpColor('#c8dce8','#d0dce8', 0)
                : lerpColor('#161630','#1a1a38', nightBlend),
            .55
        );

        /* — Near mountains — */
        drawMountainLayer(
            c,
            MOUNTS_NEAR,
            night
                ? lerpColor('#111128','#0e0e22', nightBlend)
                : lerpColor('#8ab4c8','#9abccc', 0),
            night
                ? lerpColor('#0d0d20','#0a0a1c', nightBlend)
                : lerpColor('#9ec4d4','#aaccda', 0),
            .72
        );

        /* — Clouds — */
        if (nightBlend < .85) {
            const alpha = 1 - nightBlend * .9;
            CLOUDS.forEach(cl => {
                drawCloud(c, cl.x * W, cl.y * H, cl.w * W, cl.h * H, cl.puffs, alpha);
            });
        }
    }

    function drawMountainLayer(c, layer, colTop, colBot, baseY) {
        const bY = H * baseY;
        const totW = layer.peaks.reduce((s, p) => s + p.w * W * .65, 0);
        const off  = ((layer.offset % 1) + 1) % 1;

        for (let rep = -1; rep <= 2; rep++) {
            let cx = -off * totW + rep * totW;
            layer.peaks.forEach(p => {
                const pw = p.w * W;
                const ph = p.h * H;
                const px = cx;
                const grad = c.createLinearGradient(px + pw/2, bY - ph, px + pw/2, bY);
                grad.addColorStop(0, colTop);
                grad.addColorStop(1, colBot);
                c.beginPath();
                c.moveTo(px, bY);
                c.quadraticCurveTo(px + pw * .5, bY - ph * 1.15, px + pw, bY);
                c.fillStyle = grad;
                c.fill();
                cx += pw * .65;
            });
        }
    }

    function drawCloud(c, cx, cy, cw, ch, puffs, alpha) {
        c.globalAlpha = alpha * .82;
        c.fillStyle = '#ffffff';
        const step = cw / (puffs + 1);
        for (let i = 0; i < puffs; i++) {
            const px = cx + i * step;
            const pr = ch * (.55 + (i % 2) * .3);
            c.beginPath();
            c.arc(px, cy, pr, 0, Math.PI * 2);
            c.fill();
        }
        // Base rectangle to merge puffs
        c.fillRect(cx - cw*.1, cy, cw + step*.2, ch * .4);
        c.globalAlpha = 1;
    }

    /* ══════════════════════════
       DRAW GROUND CANVAS
    ══════════════════════════ */
    function drawGround() {
        const c = gCtx;
        c.clearRect(0, 0, W, H);

        const groundY = H * .78;
        const groundH = H - groundY;

        /* — Sky-ground horizon fill — */
        const gradSky = c.createLinearGradient(0, 0, 0, groundY);
        // transparent (sky canvas shows through)
        gradSky.addColorStop(0, 'rgba(0,0,0,0)');
        gradSky.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = gradSky;
        c.fillRect(0, 0, W, groundY);

        /* — Ground body — */
        const gc1 = night ? '#1a1410' : '#c4a86a';
        const gc2 = night ? '#0e0c08' : '#a08040';
        const groundGrad = c.createLinearGradient(0, groundY, 0, H);
        groundGrad.addColorStop(0, gc1);
        groundGrad.addColorStop(1, gc2);
        c.fillStyle = groundGrad;
        c.fillRect(0, groundY, W, groundH);

        /* — Horizon line — */
        c.fillStyle = night ? '#2a2015' : '#e8c870';
        c.fillRect(0, groundY, W, 3);

        /* — Track lane — */
        const trackY = groundY + groundH * .15;
        const trackH = groundH * .55;
        const trackGrad = c.createLinearGradient(0, trackY, 0, trackY + trackH);
        trackGrad.addColorStop(0, night ? '#141008' : '#b89050');
        trackGrad.addColorStop(1, night ? '#0c0a06' : '#906830');
        c.fillStyle = trackGrad;
        c.fillRect(0, trackY, W, trackH);

        /* — Track dashes (scrolling) — */
        const dashW = clamp(W * .04, 16, 40);
        const dashH = 3;
        const gapW  = dashW * 1.4;
        const dashY = trackY + trackH * .5 - dashH * .5;
        const totalDash = dashW + gapW;
        const dashOff = (MOUNTS_FAR.offset * W * 4) % totalDash;

        c.fillStyle = night ? 'rgba(255,240,180,0.12)' : 'rgba(255,230,120,0.35)';
        for (let x = -totalDash + dashOff; x < W + totalDash; x += totalDash) {
            c.fillRect(x, dashY, dashW, dashH);
        }

        /* — Ground texture dots — */
        GROUND_DETAILS.forEach(d => {
            const px = ((d.x + MOUNTS_NEAR.offset * 2) % 1) * W;
            const py = trackY + Math.random() * trackH * .8;
            if (d.type === 'rock') {
                c.fillStyle = night ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
                c.beginPath();
                c.ellipse(px, py, d.size, d.size * .6, 0, 0, Math.PI * 2);
                c.fill();
            }
        });

        /* — Ground shadow beneath sprites — */
        const shadowGrad = c.createLinearGradient(0, groundY - 10, 0, groundY + 6);
        shadowGrad.addColorStop(0, 'rgba(0,0,0,0.18)');
        shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = shadowGrad;
        c.fillRect(0, groundY - 10, W, 16);
    }

    /* ══════════════════════════
       UPDATE (advance offsets)
    ══════════════════════════ */
    function update() {
        if (paused) return;
        t++;

        /* Blend night smoothly */
        const target = night ? 1 : 0;
        nightBlend += (target - nightBlend) * .012;

        /* Move mountain layers */
        const spd = speed;
        MOUNTS_FAR.offset  = (MOUNTS_FAR.offset  + MOUNTS_FAR.spd  * spd) % 1;
        MOUNTS_NEAR.offset = (MOUNTS_NEAR.offset + MOUNTS_NEAR.spd * spd) % 1;

        /* Move clouds */
        CLOUDS.forEach(cl => {
            cl.x -= cl.speed * spd * 20;
            if (cl.x + cl.w < 0) {
                cl.x = 1.1 + Math.random() * .3;
                cl.y = .06 + Math.random() * .28;
            }
        });
    }

    /* ══════════════════════════
       MAIN LOOP
    ══════════════════════════ */
    function loop() {
        update();
        drawBg();
        drawGround();
        raf = requestAnimationFrame(loop);
    }

    /* ══════════════════════════
       DUST PARTICLES
    ══════════════════════════ */
    function spawnDust() {
        const wrap = document.getElementById('scene-wrap');
        if (!wrap) return;
        const count = 4 + Math.floor(Math.random() * 4);
        for (let i = 0; i < count; i++) {
            const el = document.createElement('div');
            el.className = 'dust';
            const size = 3 + Math.random() * 6;
            const dinoX = clamp(W * .08, 40, 80);
            const groundY = H * .78;
            el.style.cssText = `
                width:${size}px; height:${size}px;
                left:${dinoX + (Math.random()-0.5)*18}px;
                bottom:${H - groundY + 2}px;
                animation-duration:${.4 + Math.random()*.5}s;
            `;
            wrap.appendChild(el);
            setTimeout(() => el.remove(), 900);
        }
    }

    /* ══════════════════════════
       UTILS
    ══════════════════════════ */
    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

    /* ══════════════════════════
       PUBLIC API
    ══════════════════════════ */
    return {
        init() {
            const bgCanvas = document.getElementById('scene-bg');
            const gCanvas  = document.getElementById('scene-ground');
            if (!bgCanvas || !gCanvas) return;

            bgCtx = bgCanvas.getContext('2d');
            gCtx  = gCanvas.getContext('2d');

            resize();
            window.addEventListener('resize', resize);

            if (raf) cancelAnimationFrame(raf);
            loop();
        },

        setNight(on) {
            night = on;
        },

        setSpeed(lvl) {
            // lvl 1–10 → speed multiplier 1–4
            speed = 1 + (lvl - 1) * 0.15;
        },

        flash() {
            const wrap = document.getElementById('scene-wrap');
            if (!wrap) return;
            wrap.classList.remove('speed-flash');
            void wrap.offsetWidth; // reflow to restart animation
            wrap.classList.add('speed-flash');
            setTimeout(() => wrap.classList.remove('speed-flash'), 460);
        },

        spawnDust,

        pause(on) {
            paused = on;
            if (!on && !raf) loop();
        },

        destroy() {
            if (raf) { cancelAnimationFrame(raf); raf = null; }
            window.removeEventListener('resize', resize);
        },
    };
})();