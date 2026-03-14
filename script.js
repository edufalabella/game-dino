/* =============================================================
   DINO RUNNER — script.js
   Funcionalidades:
     1. Pontuação + Recorde (anterior)
     2. Vidas (anterior)
     3. Velocidade progressiva (anterior)
     4. Pausa (anterior)
     5. Tela inicial + restart (anterior)
     ─── NOVAS ───
     6. Power-ups coletáveis (escudo, lento, 2x pontos, pulo duplo)
     7. Placar Top-5 com nomes (localStorage)
     8. Sistema de conquistas (11 troféus)
     9. Modo noturno (ativa em score 500, alterna a cada 500)
    10. Sons 8-bit (AudioContext sintético, sem arquivos externos)
    11. Combo multiplier (cactos pulados sem levar dano)
    12. Skins desbloqueáveis (6 skins, desbloqueadas por score acumulado)
    13. Missões diárias (3 missões por dia, salvas no localStorage)
   ============================================================= */

// ─────────────────────────────────────────────
// ESTADO GLOBAL
// ─────────────────────────────────────────────
let score          = 0;
let highScore      = parseInt(localStorage.getItem('dino_hs')) || 0;
let lives          = 3;
let speedLevel     = 1;
let cactusSpeed    = 12;
let isPaused       = false;
let isGameOver     = false;
let gameStarted    = false;
let position       = 0;
let isJumping      = false;
let jumpCount      = 0;       // para pulo duplo
let isInvincible   = false;
let isDescending   = false;   // true durante a descida do pulo

// Combo
let combo          = 1;
let comboTimer     = null;

// Power-up ativo
let activePowerUp  = null;   // 'shield' | 'slow' | 'double' | 'doublejump'
let powerUpTimer   = null;

// Modo noturno
let isNight        = false;

// Timers ativos
let activeCactusIntervals = [];
let activeCactusTimers    = [];
let scoreInterval         = null;
let speedInterval         = null;
let powerUpSpawnTimer     = null;

// Sessão acumulada (para conquistas / missões)
let sessionCactusCleared  = 0;
let sessionJumps          = 0;
let sessionPowerUpsCollected = 0;

// ─────────────────────────────────────────────
// SKINS
// ─────────────────────────────────────────────
// Cada skin é um emoji gigante renderizado em canvas → dataURL
// (não depende de imagens externas; substitui background-image do .dino)
const SKINS = [
    { id: 'classic',  label: 'Classic',  emoji: '🦕', unlockScore: 0    },
    { id: 'fire',     label: 'Fogo',     emoji: '🔥', unlockScore: 300  },
    { id: 'alien',    label: 'Alien',    emoji: '👾', unlockScore: 600  },
    { id: 'robot',    label: 'Robô',     emoji: '🤖', unlockScore: 1000 },
    { id: 'dragon',   label: 'Dragão',   emoji: '🐉', unlockScore: 1500 },
    { id: 'dino2',    label: 'Dino 2',   emoji: '🦖', unlockScore: 2000 },
];
let selectedSkin = localStorage.getItem('dino_skin') || 'classic';
let allTimeHigh  = parseInt(localStorage.getItem('dino_alltime')) || 0;

function emojiToDataURL(emoji) {
    const c = document.createElement('canvas');
    c.width = c.height = 60;
    const ctx = c.getContext('2d');
    ctx.font = '44px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, 30, 32);
    return c.toDataURL();
}

function applySkin(el, skinId) {
    const skin = SKINS.find(s => s.id === skinId) || SKINS[0];
    el.style.backgroundImage = `url(${emojiToDataURL(skin.emoji)})`;
    el.style.backgroundSize = 'contain';
    el.style.backgroundRepeat = 'no-repeat';
}

// ─────────────────────────────────────────────
// SONS 8-BIT (AudioContext — sem arquivos)
// ─────────────────────────────────────────────
let audioCtx = null;
function getAudioCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    return audioCtx;
}

function playTone(freq, type, duration, volume = 0.2, delay = 0) {
    try {
        const ctx = getAudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
        gain.gain.setValueAtTime(volume, ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + duration + 0.05);
    } catch(e) {}
}

const SFX = {
    jump:       () => { playTone(520, 'square', 0.08); playTone(660, 'square', 0.08, 0.15, 0.08); },
    land:       () => playTone(180, 'square', 0.07, 0.12),
    hit:        () => { playTone(200, 'sawtooth', 0.12); playTone(150, 'sawtooth', 0.15, 0.15, 0.1); },
    powerup:    () => { [523,659,784,1047].forEach((f,i) => playTone(f,'sine',0.1,0.2,i*0.07)); },
    combo:      () => playTone(880, 'square', 0.06, 0.15),
    achievement:() => { [784,988,1175,1568].forEach((f,i) => playTone(f,'sine',0.12,0.18,i*0.08)); },
    gameover:   () => { [300,250,200,150].forEach((f,i) => playTone(f,'sawtooth',0.15,0.2,i*0.1)); },
    nightmode:  () => { [440,330,220].forEach((f,i) => playTone(f,'triangle',0.15,0.15,i*0.12)); },
    mission:    () => { [659,784,988,1175].forEach((f,i) => playTone(f,'sine',0.1,0.2,i*0.07)); },
};

// ─────────────────────────────────────────────
// CONQUISTAS
// ─────────────────────────────────────────────
const ACHIEVEMENTS = [
    { id: 'first_jump',   label: '1º Pulo!',        desc: 'Pule pela primeira vez',          icon: '🦘', check: () => sessionJumps >= 1 },
    { id: 'score_100',    label: 'Centena!',         desc: 'Alcance 100 pontos',              icon: '💯', check: () => score >= 100 },
    { id: 'score_500',    label: 'Quinhentos!',      desc: 'Alcance 500 pontos',              icon: '⭐', check: () => score >= 500 },
    { id: 'score_1000',   label: 'Mil Pontos!',      desc: 'Alcance 1000 pontos',             icon: '🌟', check: () => score >= 1000 },
    { id: 'combo5',       label: 'Combo x5',         desc: 'Alcance combo x5',                icon: '🔥', check: () => combo >= 5 },
    { id: 'combo10',      label: 'COMBO x10!',       desc: 'Alcance combo x10',               icon: '💥', check: () => combo >= 10 },
    { id: 'powerup3',     label: 'Power Hunter',     desc: 'Colete 3 power-ups',              icon: '⚡', check: () => sessionPowerUpsCollected >= 3 },
    { id: 'survive_night','label': 'Noturno',        desc: 'Sobreviva ao modo noturno',       icon: '🌙', check: () => isNight && score >= 1 },
    { id: 'speedlv5',     label: 'Veloz!',           desc: 'Chegue ao nível 5 de velocidade', icon: '🚀', check: () => speedLevel >= 5 },
    { id: 'no_hit',       label: 'Sem Dano',         desc: 'Vença com 3 vidas intactas (score 200)', icon: '🛡️', check: () => lives === 3 && score >= 200 },
    { id: 'doublejump',   label: 'Pulo Duplo!',      desc: 'Use o power-up de pulo duplo',    icon: '🌀', check: () => activePowerUp === 'doublejump' },
];
let unlockedAchievements = JSON.parse(localStorage.getItem('dino_achievements') || '[]');

function checkAchievements() {
    ACHIEVEMENTS.forEach(a => {
        if (!unlockedAchievements.includes(a.id) && a.check()) {
            unlockedAchievements.push(a.id);
            localStorage.setItem('dino_achievements', JSON.stringify(unlockedAchievements));
            showToast(`${a.icon} Conquista: ${a.label}`, 'achievement');
            SFX.achievement();
        }
    });
}

// ─────────────────────────────────────────────
// PLACAR TOP-5
// ─────────────────────────────────────────────
function getLeaderboard() {
    return JSON.parse(localStorage.getItem('dino_leaderboard') || '[]');
}
function saveLeaderboard(lb) {
    localStorage.setItem('dino_leaderboard', JSON.stringify(lb));
}
function isTopScore(s) {
    const lb = getLeaderboard();
    return lb.length < 5 || s > lb[lb.length - 1]?.score;
}
function addToLeaderboard(name, s) {
    const lb = getLeaderboard();
    lb.push({ name: name.toUpperCase() || 'AAA', score: s });
    lb.sort((a, b) => b.score - a.score);
    lb.splice(5);
    saveLeaderboard(lb);
}
function renderLeaderboard(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const lb = getLeaderboard();
    if (!lb.length) { el.innerHTML = '<p class="lb-empty">Nenhum recorde ainda!</p>'; return; }
    el.innerHTML = '<p class="lb-title">🏆 TOP 5</p>' +
        lb.map((e, i) => `<div class="lb-row"><span class="lb-rank">#${i+1}</span><span class="lb-name">${e.name}</span><span class="lb-score">${e.score}</span></div>`).join('');
}

// ─────────────────────────────────────────────
// MISSÕES DIÁRIAS
// ─────────────────────────────────────────────
const ALL_MISSIONS = [
    { id: 'm_jump20',   label: 'Pule 20 vezes',            target: 20,  stat: 'jumps'     },
    { id: 'm_score300', label: 'Alcance 300 pontos',        target: 300, stat: 'score'     },
    { id: 'm_score500', label: 'Alcance 500 pontos',        target: 500, stat: 'score'     },
    { id: 'm_combo5',   label: 'Combo x5',                  target: 5,   stat: 'combo'     },
    { id: 'm_pu2',      label: 'Colete 2 power-ups',        target: 2,   stat: 'powerups'  },
    { id: 'm_nohit',    label: 'Sobreviva com 3 vidas',     target: 1,   stat: 'nohit'     },
    { id: 'm_speed4',   label: 'Chegue ao nível 4',         target: 4,   stat: 'speed'     },
    { id: 'm_jump50',   label: 'Pule 50 vezes no total',    target: 50,  stat: 'jumps'     },
];

function getDailyMissions() {
    const today = new Date().toISOString().slice(0, 10);
    const saved = JSON.parse(localStorage.getItem('dino_missions') || '{}');
    if (saved.date === today) return saved.missions;
    // Gera 3 missões aleatórias novas
    const shuffled = [...ALL_MISSIONS].sort(() => Math.random() - 0.5).slice(0, 3);
    const missions = shuffled.map(m => ({ ...m, progress: 0, done: false }));
    localStorage.setItem('dino_missions', JSON.stringify({ date: today, missions }));
    return missions;
}
function saveDailyMissions(missions) {
    const today = new Date().toISOString().slice(0, 10);
    localStorage.setItem('dino_missions', JSON.stringify({ date: today, missions }));
}
function updateMissions() {
    const missions = getDailyMissions();
    missions.forEach(m => {
        if (m.done) return;
        let prev = m.progress;
        if (m.stat === 'jumps')    m.progress = sessionJumps;
        if (m.stat === 'score')    m.progress = score;
        if (m.stat === 'combo')    m.progress = combo;
        if (m.stat === 'powerups') m.progress = sessionPowerUpsCollected;
        if (m.stat === 'speed')    m.progress = speedLevel;
        if (m.stat === 'nohit')    m.progress = (lives === 3 && score >= 200) ? 1 : 0;
        if (!m.done && m.progress >= m.target) {
            m.done = true;
            showToast(`📋 Missão: ${m.label}`, 'mission');
            SFX.mission();
            score += 100; // bônus
            showToast('+100 bônus de missão!', 'bonus');
        }
    });
    saveDailyMissions(missions);
}
function renderMissions(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const missions = getDailyMissions();
    el.innerHTML = '<p class="lb-title">📋 MISSÕES DO DIA</p>' +
        missions.map(m => {
            const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
            return `<div class="mission-row ${m.done ? 'done' : ''}">
                <span class="mission-label">${m.label}</span>
                <div class="mission-bar"><div class="mission-fill" style="width:${pct}%"></div></div>
                <span class="mission-pct">${m.done ? '✅' : pct + '%'}</span>
            </div>`;
        }).join('');
}

// ─────────────────────────────────────────────
// MODO NOTURNO
// ─────────────────────────────────────────────
function setNightMode(on) {
    isNight = on;
    document.body.classList.toggle('night', on);
    Scene.setNight(on);
    if (on) showToast('🌙 Modo Noturno!', 'night');
    SFX.nightmode();
}

// ─────────────────────────────────────────────
// TOAST (notificação flutuante)
// ─────────────────────────────────────────────
let toastQueue = [];
let toastBusy  = false;
function showToast(msg, type = 'info') {
    toastQueue.push({ msg, type });
    if (!toastBusy) processToast();
}
function processToast() {
    if (!toastQueue.length) { toastBusy = false; return; }
    toastBusy = true;
    const { msg, type } = toastQueue.shift();
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.className = `toast toast-${type}`;
    el.classList.remove('hidden');
    setTimeout(() => {
        el.classList.add('hidden');
        setTimeout(processToast, 300);
    }, 2000);
}

// ─────────────────────────────────────────────
// POWER-UPS
// ─────────────────────────────────────────────
const POWERUP_TYPES = [
    { id: 'shield',     emoji: '🛡️', label: 'Escudo!',       duration: 5000  },
    { id: 'slow',       emoji: '🐢', label: 'Câmera Lenta!', duration: 4000  },
    { id: 'double',     emoji: '⭐', label: '2x Pontos!',    duration: 6000  },
    { id: 'doublejump', emoji: '🌀', label: 'Pulo Duplo!',   duration: 7000  },
];

function spawnPowerUp() {
    if (isGameOver || isPaused) return;
    const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
    const el   = document.createElement('div');
    el.classList.add('powerup');
    el.textContent = type.emoji;
    let px = 1100;
    const bg = document.getElementById('background');
    bg.appendChild(el);
    el.style.left   = px + 'px';
    el.style.bottom = (30 + Math.random() * 80) + 'px';

    const iv = setInterval(() => {
        if (isPaused) return;
        if (isGameOver) { clearInterval(iv); el.remove(); return; }
        if (px < -60) { clearInterval(iv); el.remove(); return; }
        // colisão com dino
        const dinoEl = document.getElementById('dino');
        if (dinoEl) {
            const dinoBottom = position;
            const dinoTop    = dinoBottom + 60;
            const elBottom   = parseInt(el.style.bottom);
            const elTop      = elBottom + 50;
            if (px > 0 && px < 80 && dinoTop > elBottom && dinoBottom < elTop) {
                clearInterval(iv);
                el.remove();
                activatePowerUp(type);
                return;
            }
        }
        px -= cactusSpeed;
        el.style.left = px + 'px';
    }, 20);
    activeCactusIntervals.push(iv);

    // Próximo power-up em 8–18s
    powerUpSpawnTimer = setTimeout(spawnPowerUp, 8000 + Math.random() * 10000);
}

function activatePowerUp(type) {
    SFX.powerup();
    sessionPowerUpsCollected++;
    activePowerUp = type.id;
    showToast(`${type.emoji} ${type.label}`, 'powerup');

    if (type.id === 'slow') cactusSpeed = Math.max(4, cactusSpeed - 4);

    // Indicador no HUD
    const hud = document.getElementById('hud');
    let ind = document.getElementById('powerup-indicator');
    if (!ind) {
        ind = document.createElement('div');
        ind.id = 'powerup-indicator';
        ind.className = 'hud-block powerup-active';
        hud.appendChild(ind);
    }
    ind.textContent = type.emoji;

    if (powerUpTimer) clearTimeout(powerUpTimer);
    powerUpTimer = setTimeout(() => {
        activePowerUp = null;
        if (type.id === 'slow') cactusSpeed = Math.min(22, 12 + (speedLevel - 1) * 1.5);
        if (ind) ind.remove();
    }, type.duration);

    checkAchievements();
    updateMissions();
}

// ─────────────────────────────────────────────
// SKINS — RENDER SELETOR
// ─────────────────────────────────────────────
function renderSkinSelector() {
    const el = document.getElementById('skin-options');
    if (!el) return;
    el.innerHTML = '';
    SKINS.forEach(s => {
        const unlocked = allTimeHigh >= s.unlockScore;
        const btn = document.createElement('div');
        btn.className = 'skin-btn' + (selectedSkin === s.id ? ' selected' : '') + (unlocked ? '' : ' locked');
        btn.innerHTML = `<span class="skin-emoji">${s.emoji}</span><span class="skin-name">${unlocked ? s.label : '🔒 '+s.unlockScore}</span>`;
        if (unlocked) {
            btn.addEventListener('click', () => {
                selectedSkin = s.id;
                localStorage.setItem('dino_skin', selectedSkin);
                renderSkinSelector();
            });
        }
        el.appendChild(btn);
    });
}

// ─────────────────────────────────────────────
// INICIALIZAÇÃO / TELA INICIAL
// ─────────────────────────────────────────────
function renderAchievements(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = '<div class="ach-grid">' +
        ACHIEVEMENTS.map(a => {
            const done = unlockedAchievements.includes(a.id);
            return '<div class="ach-row ' + (done ? 'unlocked' : '') + '">' +
                '<span class="ach-icon">' + a.icon + '</span>' +
                '<div class="ach-text">' +
                '<span class="ach-label">' + a.label + '</span>' +
                '<span class="ach-desc">' + a.desc + '</span>' +
                '</div></div>';
        }).join('') + '</div>';
}

function initStartScreen() {
    document.getElementById('highscore').textContent = highScore;
    renderSkinSelector();
    renderLeaderboard('leaderboard-start');
    renderMissions('missions-start');
    renderAchievements('achievements-start');
}
initStartScreen();

// ─────────────────────────────────────────────
// INICIAR JOGO
// ─────────────────────────────────────────────
function startGame() {
    gameStarted    = true;
    score          = 0;
    lives          = 3;
    speedLevel     = 1;
    cactusSpeed    = 12;
    isPaused       = false;
    isGameOver     = false;
    isJumping      = false;
    jumpCount      = 0;
    position       = 0;
    combo          = 1;
    activePowerUp  = null;
    isNight        = false;
    sessionCactusCleared     = 0;
    sessionJumps             = 0;
    sessionPowerUpsCollected = 0;

    document.getElementById('start-screen').style.display = 'none';
    Scene.init();

    // Aplica skin
    const dinoEl = document.getElementById('dino');
    applySkin(dinoEl, selectedSkin);

    updateHUD();
    startScoreCounter();
    startSpeedProgression();
    createCactus();
    // Primeiro power-up entre 5–12s
    powerUpSpawnTimer = setTimeout(spawnPowerUp, 5000 + Math.random() * 7000);
}

// ─────────────────────────────────────────────
// REINICIAR JOGO
// ─────────────────────────────────────────────
function restartGame() {
    activeCactusIntervals.forEach(id => clearInterval(id));
    activeCactusTimers.forEach(id => clearTimeout(id));
    activeCactusIntervals = [];
    activeCactusTimers    = [];
    if (scoreInterval)    clearInterval(scoreInterval);
    if (speedInterval)    clearInterval(speedInterval);
    if (powerUpSpawnTimer)clearTimeout(powerUpSpawnTimer);
    if (powerUpTimer)     clearTimeout(powerUpTimer);
    if (comboTimer)       clearTimeout(comboTimer);

    document.querySelectorAll('.cactus, .powerup').forEach(e => e.remove());

    // Remove indicador de power-up
    const ind = document.getElementById('powerup-indicator');
    if (ind) ind.remove();

    // Recria dino
    const old = document.getElementById('dino');
    if (old) old.remove();
    const nd = document.createElement('div');
    nd.classList.add('dino');
    nd.id = 'dino';
    document.getElementById('background').appendChild(nd);

    // Reset modo noturno
    document.body.classList.remove('night');
    Scene.setNight(false);
    Scene.setSpeed(1);

    startGame();
}

// ─────────────────────────────────────────────
// HUD
// ─────────────────────────────────────────────
function updateHUD() {
    const scoreEl = document.getElementById('score');
    const hsEl    = document.getElementById('highscore');
    const spEl    = document.getElementById('speed-level');
    const comboEl = document.getElementById('combo-display');
    if (scoreEl) scoreEl.textContent = score;
    if (hsEl)    hsEl.textContent    = highScore;
    if (spEl)    spEl.textContent    = speedLevel;
    if (comboEl) {
        comboEl.textContent = `x${combo}`;
        comboEl.className   = combo >= 5 ? 'combo-hot' : '';
    }

    const livesContainer = document.getElementById('lives-icons');
    if (livesContainer) {
        livesContainer.innerHTML = '';
        for (let i = 0; i < 3; i++) {
            const h = document.createElement('span');
            h.className = 'life' + (i >= lives ? ' lost' : '');
            h.textContent = i < lives ? '♥' : '♡';
            livesContainer.appendChild(h);
        }
    }
}

// ─────────────────────────────────────────────
// CONTADOR DE PONTOS
// ─────────────────────────────────────────────
function startScoreCounter() {
    scoreInterval = setInterval(() => {
        if (isPaused || isGameOver) return;
        const gain = speedLevel * combo * (activePowerUp === 'double' ? 2 : 1);
        score += gain;
        if (score > highScore) {
            highScore = score;
            localStorage.setItem('dino_hs', highScore);
        }
        if (score > allTimeHigh) {
            allTimeHigh = score;
            localStorage.setItem('dino_alltime', allTimeHigh);
        }
        updateHUD();
        checkAchievements();
        updateMissions();

        // Modo noturno: ativa em 500 e alterna a cada 500
        const nightThreshold = 500;
        const segment = Math.floor(score / nightThreshold);
        const shouldBeNight = segment % 2 === 1;
        if (shouldBeNight !== isNight) setNightMode(shouldBeNight);
    }, 100);
}

// ─────────────────────────────────────────────
// PROGRESSÃO DE VELOCIDADE
// ─────────────────────────────────────────────
function startSpeedProgression() {
    speedInterval = setInterval(() => {
        if (isPaused || isGameOver) return;
        const nextLevel = Math.floor(score / 400) + 1;
        if (nextLevel > speedLevel) {
            speedLevel = nextLevel;
            if (activePowerUp !== 'slow') cactusSpeed = Math.min(22, 12 + (speedLevel - 1) * 1.5);
            Scene.setSpeed(speedLevel);
            updateHUD();
            Scene.flash();
            showToast(`⚡ Nível ${speedLevel}!`, 'speed');
            checkAchievements();
        }
    }, 500);
}

// ─────────────────────────────────────────────
// PULO
// ─────────────────────────────────────────────
function handleKey(event) {
    const isSpace = event.keyCode === 32 || event.code === 'Space' || event.code === 'ArrowUp';

    // Tela inicial
    if (!gameStarted && isSpace) { startGame(); return; }

    // Game over → restart
    if (isGameOver && isSpace) { restartGame(); return; }

    // Pausa
    if (event.key === 'p' || event.key === 'P') { togglePause(); return; }

    // Pulo
    if (isSpace && !isPaused && gameStarted) {
        const maxJumps = activePowerUp === 'doublejump' ? 2 : 1;
        if (jumpCount < maxJumps) jump();
    }
}

function jump() {
    isJumping = true;
    isDescending = false;
    jumpCount++;
    sessionJumps++;
    SFX.jump();
    checkAchievements();

    const dinoEl = document.getElementById('dino');
    if (dinoEl) dinoEl.classList.add('jumping');

    // Reset posição se pulo duplo no ar
    if (jumpCount === 2) position = Math.max(position, 80);

    // Pulo: sobe em steps maiores (mais rápido), desce suavemente
    let upStep   = 20;   // px por frame subindo — mais lento e alto
    let downStep = 12;   // px por frame descendo — descida suave
    const upIv = setInterval(() => {
        if (isPaused) return;
        const d = document.getElementById('dino');
        if (!d) { clearInterval(upIv); return; }
        if (position >= 220) {
            clearInterval(upIv);
            isDescending = true;
            const downIv = setInterval(() => {
                if (isPaused) return;
                const d2 = document.getElementById('dino');
                if (!d2) { clearInterval(downIv); return; }
                if (position <= 0) {
                    clearInterval(downIv);
                    position = 0;
                    isJumping = false;
                    jumpCount = 0;
                    isDescending = false;
                    d2.classList.remove('jumping');
                    SFX.land();
                    Scene.spawnDust();
                } else {
                    position -= downStep;
                    d2.style.bottom = position + 'px';
                }
            }, 12);
            activeCactusIntervals.push(downIv);
            if (activeCactusIntervals.length > 60) activeCactusIntervals.splice(0, 30);
        } else {
            position += upStep;
            d.style.bottom = position + 'px';
        }
    }, 12);
    activeCactusIntervals.push(upIv);
    if (activeCactusIntervals.length > 60) activeCactusIntervals.splice(0, 30);
}

// ─────────────────────────────────────────────
// PAUSA
// ─────────────────────────────────────────────
function togglePause() {
    if (isGameOver || !gameStarted) return;
    isPaused = !isPaused;
    const ps = document.getElementById('pause-screen');
    const bg = document.getElementById('background');
    if (ps) ps.style.display = isPaused ? 'flex' : 'none';
    if (bg) bg.style.animationPlayState = isPaused ? 'paused' : 'running';
}

// ─────────────────────────────────────────────
// GERAÇÃO DE CACTOS
// ─────────────────────────────────────────────
let cactusCount = 0; // alterna tipos

function createCactus() {
    if (isGameOver) return;
    const bg = document.getElementById('background');
    if (!bg) return;

    // Tipos: 0 = simples, 1 = duplo, 2 = alto
    // Duplo só aparece a partir do nível 2, alto a partir do nível 3
    const availableTypes = [0];
    if (speedLevel >= 2) availableTypes.push(1);
    if (speedLevel >= 3) availableTypes.push(2);
    const type = availableTypes[cactusCount % availableTypes.length];
    cactusCount++;

    // Cria container do obstáculo
    const obstacle = document.createElement('div');
    obstacle.classList.add('obstacle-wrap');
    let cp = 1100;
    bg.appendChild(obstacle);
    obstacle.style.left = cp + 'px';

    if (type === 0) {
        // Cacto simples
        const c = document.createElement('div');
        c.classList.add('cactus');
        obstacle.appendChild(c);

    } else if (type === 1) {
        // Cacto duplo — dois cactos lado a lado
        const c1 = document.createElement('div');
        c1.classList.add('cactus', 'cactus-double-a');
        const c2 = document.createElement('div');
        c2.classList.add('cactus', 'cactus-double-b');
        obstacle.appendChild(c1);
        obstacle.appendChild(c2);

    } else if (type === 2) {
        // Cacto alto — mais alto, exige pulo mais preciso
        const c = document.createElement('div');
        c.classList.add('cactus', 'cactus-tall');
        obstacle.appendChild(c);
    }

    // Altura de colisão varia por tipo
    const collisionH = type === 2 ? 70 : 45;
    // Largura de colisão varia por tipo (duplo é mais largo)
    const collisionW = type === 1 ? 60 : 40;

    const iv = setInterval(() => {
        if (isPaused) return;
        if (isGameOver) { clearInterval(iv); return; }
        const d = document.getElementById('dino');
        if (!d) { clearInterval(iv); return; }

        if (cp < -80) {
            clearInterval(iv);
            if (bg.contains(obstacle)) bg.removeChild(obstacle);
            // Cacto passou → incrementa combo
            sessionCactusCleared++;
            combo = Math.min(10, combo + 1);
            if (combo > 1) SFX.combo();
            updateHUD();
            checkAchievements();
            updateMissions();
            // Reset timer do combo
            if (comboTimer) clearTimeout(comboTimer);
            comboTimer = setTimeout(() => { combo = 1; updateHUD(); }, 4000);

        } else if (cp > -10 && cp < collisionW && position < collisionH && !isDescending) {
            // Colisão
            if (activePowerUp === 'shield') {
                activePowerUp = null;
                if (powerUpTimer) clearTimeout(powerUpTimer);
                const ind = document.getElementById('powerup-indicator');
                if (ind) ind.remove();
                showToast('🛡️ Escudo absorveu!', 'shield');
                clearInterval(iv);
                if (bg.contains(obstacle)) bg.removeChild(obstacle);
                return;
            }
            clearInterval(iv);
            if (bg.contains(obstacle)) bg.removeChild(obstacle);
            handleCollision();

        } else {
            cp -= cactusSpeed;
            obstacle.style.left = cp + 'px';
        }
    }, 20);
    activeCactusIntervals.push(iv);
    // Prune dead IDs to prevent memory bloat
    if (activeCactusIntervals.length > 60) activeCactusIntervals.splice(0, 30);
    if (activeCactusTimers.length > 30)    activeCactusTimers.splice(0, 15);

    const delay = Math.max(1400, 4000 - speedLevel * 100) + Math.random() * 1800;
    const t = setTimeout(() => { if (!isGameOver) createCactus(); }, delay);
    activeCactusTimers.push(t);
}

// ─────────────────────────────────────────────
// COLISÃO / VIDAS
// ─────────────────────────────────────────────
function handleCollision() {
    if (isInvincible) return;
    SFX.hit();
    lives--;
    combo = 1;
    updateHUD();
    // Shake na tela
    document.body.classList.add('shake');
    setTimeout(() => document.body.classList.remove('shake'), 400);

    if (lives <= 0) {
        gameOver();
        return;
    }
    // Invencibilidade temporária
    isInvincible = true;
    const d = document.getElementById('dino');
    if (!d) return;
    d.classList.add('hit');
    let blinks = 0;
    const blinkIv = setInterval(() => {
        blinks++;
        if (d) d.style.opacity = blinks % 2 === 0 ? '1' : '0.2';
        if (blinks >= 12) {
            clearInterval(blinkIv);
            if (d) { d.style.opacity = '1'; d.classList.remove('hit'); }
            isInvincible = false;
        }
    }, 100);
}

// ─────────────────────────────────────────────
// GAME OVER
// ─────────────────────────────────────────────
function gameOver() {
    isGameOver = true;
    if (scoreInterval)    clearInterval(scoreInterval);
    if (speedInterval)    clearInterval(speedInterval);
    if (powerUpSpawnTimer)clearTimeout(powerUpSpawnTimer);
    SFX.gameover();

    const final = score;
    const isTop = isTopScore(final);

    if (isTop && final > 0) {
        // Mostra modal para digitar nome
        const modal = document.getElementById('name-modal');
        if (modal) {
            modal.style.display = 'flex';
            const btn = document.getElementById('save-score-btn');
            const inp = document.getElementById('player-name-input');
            if (btn && inp) {
                btn.onclick = () => {
                    addToLeaderboard(inp.value || 'AAA', final);
                    modal.style.display = 'none';
                    showGameOverScreen(final);
                };
            }
        }
    } else {
        showGameOverScreen(final);
    }
}

function showGameOverScreen(final) {
    const lb = getLeaderboard();
    const missions = getDailyMissions();
    const doneMissions = missions.filter(m => m.done).length;

    document.body.innerHTML = `
        <div class="game-over-screen">
            <h1 class="game-over-title">FIM DE JOGO</h1>
            <div class="final-cards">
                <div class="final-card"><span class="fc-label">PONTUAÇÃO</span><span class="fc-value">${final}</span></div>
                <div class="final-card"><span class="fc-label">RECORDE</span><span class="fc-value">${highScore} ${final >= highScore && final > 0 ? '🏆' : ''}</span></div>
                <div class="final-card"><span class="fc-label">NÍVEL</span><span class="fc-value">${speedLevel}</span></div>
                <div class="final-card"><span class="fc-label">COMBO MAX</span><span class="fc-value">x${combo}</span></div>
                <div class="final-card"><span class="fc-label">MISSÕES</span><span class="fc-value">${doneMissions}/3</span></div>
            </div>
            <div class="go-leaderboard">
                <p class="lb-title">🏆 TOP 5</p>
                ${lb.map((e,i)=>`<div class="lb-row ${e.score===final&&i===lb.findIndex(x=>x.score===final)?'highlight':''}"><span class="lb-rank">#${i+1}</span><span class="lb-name">${e.name}</span><span class="lb-score">${e.score}</span></div>`).join('')}
            </div>
            <div class="go-restart blink-text">▶ PRESSIONE ESPAÇO PARA JOGAR NOVAMENTE</div>
        </div>
    `;
    // Re-add keydown for restart since innerHTML replaced everything
    document.addEventListener('keydown', e => {
        if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); restartGame(); }
    });
}

// ─────────────────────────────────────────────
// LISTENERS
// ─────────────────────────────────────────────
document.addEventListener('keydown', e => {
    if (e.code === 'Space' || e.code === 'ArrowUp') e.preventDefault();
    handleKey(e);
});