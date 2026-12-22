const skillButton = document.getElementById('skill-tree-btn');
const skillOverlay = document.getElementById('skill-tree-overlay');
const skillTreeClose = document.getElementById('close-overlay-btn');
const startGameButton = document.getElementById('start-game-btn');
const canvas = document.getElementById('game-canvas');
const startScreen = document.getElementById('start-screen-overlay');
const currencyDisplay = document.getElementById('currency-display');
const healthDisplay = document.getElementById('health-display');
const ctx = canvas.getContext('2d');

const branchDetailOverlay = document.getElementById('branch-detail-overlay');
const branchTitle = document.getElementById('branch-title');
const branchDesc = document.getElementById('branch-desc');
const backToBranchesBtn = document.getElementById('back-to-branches-btn');
const closeBranchOverlayBtn = document.getElementById('close-branch-overlay-btn');
const branchButtons = document.querySelectorAll('.branch-btn');

let lastSelectedBranch = null;

let score = 0;
let health = 100;
let invulnerableTimer = 0;
let ammo = 6;
const maxAmmo = 6;
let isReloading = false;
let lastShotTime = 0;
const shotDelay = 350;
let isMouseDown = false;
let shotCount = 0;

let currentWave = 1;
let waveTimer = 0;
let enemiesToSpawn = 5;
let enemiesSpawnedThisWave = 0;
let bossActive = false;
let boss = null;
let bossAttackTimer = 0;
let waveTransitionActive = false;
let transitionCountdown = 3;
let countdownTimer = 0;
let isPaused = true;
let bossDefeatCount = 0;

const upgrades = {
    meteorsTier: 0,
    electricTier: 0,
    spikesTier: 0,
    katanaTier: 0,
    multishotTier: 0
};

let meteorTimer = 0;
let spikesTimer = 0;
let katanaCooldown = 0;
let katanaParryActive = false;

const meteors = [];
const fires = [];
const damagePopups = [];
const activeSpikes = [];
const activePoisonTicks = [];
const katanaSlashes = [];
const electricArcs = [];

const addDamagePopup = (x, y, amount) => {
    damagePopups.push({
        x: x,
        y: y,
        text: amount.toString(),
        timer: 45,
        vy: -1.5
    });
};

const resetGame = () => {
    score = 0;
    health = 100;
    ammo = maxAmmo;
    isReloading = false;
    lastShotTime = 0;
    currentWave = 1;
    waveTimer = 0;
    enemiesToSpawn = 5;
    enemiesSpawnedThisWave = 0;
    bossActive = false;
    boss = null;
    waveTransitionActive = false;
    isPaused = true;
    bossDefeatCount = 0;
    shotCount = 0;
    upgrades.meteorsTier = 0;
    upgrades.electricTier = 0;
    upgrades.spikesTier = 0;
    upgrades.katanaTier = 0;
    upgrades.multishotTier = 0;
    meteorTimer = 0;
    spikesTimer = 0;
    katanaCooldown = 0;
    katanaParryActive = false;
    currencyDisplay.textContent = score;
    healthDisplay.textContent = health;
    enemies.length = 0;
    projectiles.length = 0;
    enemyProjectiles.length = 0;
    meteors.length = 0;
    fires.length = 0;
    damagePopups.length = 0;
    activeSpikes.length = 0;
    activePoisonTicks.length = 0;
    katanaSlashes.length = 0;
    electricArcs.length = 0;
    player.x = 380;
    player.y = 230;
    startScreen.classList.remove('hidden');
    skillOverlay.classList.add('hidden');
    branchDetailOverlay.classList.add('hidden');
};

startGameButton.addEventListener('click', () => {
    startScreen.classList.add('hidden');
    isPaused = false;
});

skillButton.addEventListener('click', () => {
    if (startScreen.classList.contains('hidden')) {
        isPaused = true;
        if (isReloading) {
            ammo = maxAmmo;
            isReloading = false;
        }
        if (lastSelectedBranch) {
            openBranchDetail(lastSelectedBranch);
        } else {
            skillOverlay.classList.remove('hidden');
        }
    }
});

skillTreeClose.addEventListener('click', () => {
    skillOverlay.classList.add('hidden');
    isPaused = false;
});

const branchData = {
    meteors: { title: 'Meteors Branch', desc: 'Call down fiery meteors to crash into enemies!' },
    electric: { title: 'Electricity Branch', desc: 'Projectiles arc electricity to damage nearby enemies!' },
    spikes: { title: 'Spikes Branch', desc: 'Periodically drop damaging spikes at your feet!' },
    katana: { title: 'Katana Branch', desc: 'Slash nearby enemies with swift blade strikes!' },
    multishot: { title: 'Multi-shot Branch', desc: 'Fire multiple projectiles in succession!' }
};

branchButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        const branchKey = btn.getAttribute('data-branch');
        lastSelectedBranch = branchKey;
        skillOverlay.classList.add('hidden');
        openBranchDetail(branchKey);
    });
});

const openBranchDetail = (branchKey) => {
    const data = branchData[branchKey];
    branchTitle.textContent = data.title;
    branchDesc.textContent = data.desc;
    
    const detailContainer = branchDetailOverlay.querySelector('.feature-cards-container');
    let tier = 0;
    let tierText = '';
    let cost = 350;

    if (branchKey === 'meteors') {
        tier = upgrades.meteorsTier;
        if (tier === 0) { tierText = 'Tier 1: Every 10s, a meteor crashes down for 5 splash damage!'; cost = 350; }
        else if (tier === 1) { tierText = 'Tier 2: Cooldown reduced to 8s. Leaves fire zones that burn enemies!'; cost = 500; }
        else if (tier === 2) { tierText = 'Tier 3: Cooldown reduced to 5s. Meteors explode into 5 yellow projectiles!'; cost = 1000; }
    } else if (branchKey === 'electric') {
        tier = upgrades.electricTier;
        if (tier === 0) { tierText = 'Tier 1: Every second shot, a yellow ray arcs to the nearest enemy for 1 damage!'; cost = 350; }
        else if (tier === 1) { tierText = 'Tier 2: Electric ray arcs every shot for 1 damage!'; cost = 500; }
        else if (tier === 2) { tierText = 'Tier 3: Electric ray arcs to two secondary targets for 1 damage each!'; cost = 1000; }
    } else if (branchKey === 'spikes') {
        tier = upgrades.spikesTier;
        if (tier === 0) { tierText = 'Tier 1: Every 5s, drops spikes that hit enemies up to 3 times (2 dmg each, clears every round)!'; cost = 350; }
        else if (tier === 1) { tierText = 'Tier 2: Spikes can hit up to 4 times (2 dmg each, total 8)!'; cost = 500; }
        else if (tier === 2) { tierText = 'Tier 3: Enemies hit by spikes take poison damage (1 dmg/s for 2s)!'; cost = 1000; }
    } else if (branchKey === 'katana') {
        tier = upgrades.katanaTier;
        if (tier === 0) { tierText = 'Tier 1: Press F to swing Katana in a 45-degree slash for 2 damage!'; cost = 350; }
        else if (tier === 1) { tierText = 'Tier 2: Press F to parry incoming attacks! Negates damage and deals 2 damage to attackers.'; cost = 500; }
        else if (tier === 2) { tierText = 'Tier 3: Parrying has a longer window, reflects 3 damage, heals 1 HP, and knocks back nearby enemies without damaging them!'; cost = 1000; }
    } else if (branchKey === 'multishot') {
        tier = upgrades.multishotTier;
        if (tier === 0) { tierText = 'Tier 1: Fires a second projectile right after the first in a straight line!'; cost = 350; }
        else if (tier === 1) { tierText = 'Tier 2: Fires 3 projectiles in a spread in front!'; cost = 500; }
        else if (tier === 2) { tierText = 'Tier 3: Fires 5 projectiles in a wide spread!'; cost = 1000; }
    }

    if (tier >= 3) {
        detailContainer.innerHTML = `
            <div class="feature-card">
                <p>Maxed Out!</p>
                <button disabled>Purchased</button>
            </div>
        `;
    } else {
        detailContainer.innerHTML = `
            <div class="feature-card">
                <p>${tierText}</p>
                <button id="buy-upgrade-btn">Unlock Tier ${tier + 1} (${cost} Coins)</button>
            </div>
        `;
        
        const buyBtn = document.getElementById('buy-upgrade-btn');
        if (buyBtn) {
            buyBtn.addEventListener('click', () => {
                if (score >= cost) {
                    score -= cost;
                    currencyDisplay.textContent = score;
                    if (branchKey === 'meteors') upgrades.meteorsTier++;
                    else if (branchKey === 'electric') upgrades.electricTier++;
                    else if (branchKey === 'spikes') upgrades.spikesTier++;
                    else if (branchKey === 'katana') upgrades.katanaTier++;
                    else if (branchKey === 'multishot') upgrades.multishotTier++;
                    openBranchDetail(branchKey);
                } else {
                    alert('Not enough coins!');
                }
            });
        }
    }
    
    branchDetailOverlay.classList.remove('hidden');
};

backToBranchesBtn.addEventListener('click', () => {
    branchDetailOverlay.classList.add('hidden');
    skillOverlay.classList.remove('hidden');
});

closeBranchOverlayBtn.addEventListener('click', () => {
    branchDetailOverlay.classList.add('hidden');
    isPaused = false;
});

const player = {
    x: 380,
    y: 230,
    size: 40,
    speed: 4
};

let mouseX = canvas.width / 2;
let mouseY = canvas.height / 2;

canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;
});

const shootProjectile = () => {
    if (startScreen.classList.contains('hidden') && !isPaused) {
        const currentTime = Date.now();
        if (!isReloading && ammo > 0 && currentTime - lastShotTime >= shotDelay) {
            lastShotTime = currentTime;
            ammo--;
            shotCount++;
            const angle = Math.atan2(mouseY - (player.y + player.size / 2), mouseX - (player.x + player.size / 2));
            const speed = 7;
            
            const handleElectricity = (projX, projY, hitEnemy) => {
                if (upgrades.electricTier > 0) {
                    const shouldArc = upgrades.electricTier >= 2 || (shotCount % 2 === 0);
                    if (shouldArc && enemies.length > 0) {
                        let targets = [];
                        enemies.forEach(e => {
                            if (e !== hitEnemy) {
                                const d = Math.hypot((e.x + e.size/2) - projX, (e.y + e.size/2) - projY);
                                targets.push({ enemy: e, dist: d });
                            }
                        });
                        targets.sort((a, b) => a.dist - b.dist);

                        let count = upgrades.electricTier >= 3 ? 2 : 1;
                        for (let i = 0; i < Math.min(count, targets.length); i++) {
                            if (targets[i].dist < 200) {
                                let targetEnemy = targets[i].enemy;
                                targetEnemy.health -= 1;
                                addDamagePopup(targetEnemy.x + targetEnemy.size/2, targetEnemy.y, 1);
                                electricArcs.push({
                                    x1: projX,
                                    y1: projY,
                                    x2: targetEnemy.x + targetEnemy.size/2,
                                    y2: targetEnemy.y + targetEnemy.size/2,
                                    timer: 10
                                });
                            }
                        }
                    }
                }
            };

            const spawnBullet = (bulletAngle) => {
                projectiles.push({
                    x: player.x + player.size / 2,
                    y: player.y + player.size / 2,
                    vx: Math.cos(bulletAngle) * speed,
                    vy: Math.sin(bulletAngle) * speed,
                    width: 8,
                    height: 8,
                    color: '#ff0',
                    onHit: handleElectricity
                });
            };

            if (upgrades.multishotTier === 1) {
                spawnBullet(angle);
                setTimeout(() => {
                    if (!isPaused && startScreen.classList.contains('hidden')) {
                        spawnBullet(angle);
                    }
                }, 120);
            } else if (upgrades.multishotTier === 2) {
                spawnBullet(angle);
                spawnBullet(angle - 0.2);
                spawnBullet(angle + 0.2);
            } else if (upgrades.multishotTier >= 3) {
                spawnBullet(angle);
                spawnBullet(angle - 0.2);
                spawnBullet(angle + 0.2);
                spawnBullet(angle - 0.4);
                spawnBullet(angle + 0.4);
            } else {
                spawnBullet(angle);
            }

            if (ammo === 0) {
                isReloading = true;
                setTimeout(() => {
                    if (!isPaused) {
                        ammo = maxAmmo;
                        isReloading = false;
                    }
                }, 1800);
            }
        }
    }
};

canvas.addEventListener('mousedown', () => {
    isMouseDown = true;
    shootProjectile();
});

window.addEventListener('mouseup', () => {
    isMouseDown = false;
});

const projectiles = [];
const enemyProjectiles = [];
const enemies = [];

const spawnEnemy = (type, x, y) => {
    const extraHealth = Math.floor(bossDefeatCount / 10);
    if (type === 'normal') {
        enemies.push({ x, y, size: 30, speed: 1.5, type: 'normal', health: 2 + extraHealth });
    } else if (type === 'tank') {
        enemies.push({ x, y, size: 60, speed: 0.8, type: 'tank', health: 3 + extraHealth });
    } else if (type === 'dasher') {
        enemies.push({
            x, y, size: 25, speed: 8, type: 'dasher', health: 1 + extraHealth,
            state: 'pausing', timer: 0, dashTargetX: x, dashTargetY: y
        });
    } else if (type === 'shooter') {
        enemies.push({
            x, y, size: 30, speed: 1.2, type: 'shooter', health: 2 + extraHealth,
            shootTimer: 0
        });
    }
};

const getSpawnCoords = () => {
    let x, y;
    const side = Math.floor(Math.random() * 4);
    if (side === 0) { x = Math.random() * canvas.width; y = -30; }
    else if (side === 1) { x = Math.random() * canvas.width; y = canvas.height + 30; }
    else if (side === 2) { x = -30; y = Math.random() * canvas.height; }
    else { x = canvas.width + 30; y = Math.random() * canvas.height; }
    return { x, y };
};

const handleWaves = () => {
    if (bossActive || isPaused) return;

    if (waveTransitionActive) {
        countdownTimer++;
        if (countdownTimer > 60) {
            countdownTimer = 0;
            transitionCountdown--;
            if (transitionCountdown <= 0) {
                waveTransitionActive = false;
                currentWave++;
                activeSpikes.length = 0;
                if (currentWave % 10 === 1 && currentWave > 10) {
                    bossActive = true;
                    bossDefeatCount++;
                    const baseBossHealth = 50;
                    const bossMaxHealth = Math.round(baseBossHealth * Math.pow(1.5, bossDefeatCount));
                    const spawnDist = 200;
                    const randomAngle = Math.random() * Math.PI * 2;
                    boss = {
                        x: Math.max(50, Math.min(canvas.width - 150, canvas.width / 2 + Math.cos(randomAngle) * spawnDist)),
                        y: Math.max(50, Math.min(canvas.height - 150, canvas.height / 2 + Math.sin(randomAngle) * spawnDist)),
                        size: 100,
                        health: bossMaxHealth,
                        maxHealth: bossMaxHealth,
                        speed: 0.5
                    };
                    return;
                }
                if (currentWave === 10 && bossDefeatCount === 0) {
                    bossActive = true;
                    const spawnDist = 200;
                    const randomAngle = Math.random() * Math.PI * 2;
                    boss = {
                        x: Math.max(50, Math.min(canvas.width - 150, canvas.width / 2 + Math.cos(randomAngle) * spawnDist)),
                        y: Math.max(50, Math.min(canvas.height - 150, canvas.height / 2 + Math.sin(randomAngle) * spawnDist)),
                        size: 100,
                        health: 50,
                        maxHealth: 50,
                        speed: 0.5
                    };
                    return;
                }
                enemiesToSpawn = 5 + ((currentWave - 1) % 10) * 3;
            }
        }
        return;
    }

    if (enemies.length === 0 && enemiesSpawnedThisWave >= enemiesToSpawn) {
        waveTransitionActive = true;
        transitionCountdown = 3;
        countdownTimer = 0;
        enemiesSpawnedThisWave = 0;
        return;
    }

    waveTimer++;
    if (enemiesSpawnedThisWave < enemiesToSpawn && waveTimer > 60) {
        waveTimer = 0;
        enemiesSpawnedThisWave++;
        const coords = getSpawnCoords();
        const modWave = ((currentWave - 1) % 10) + 1;
        
        if (modWave === 1) {
            spawnEnemy('normal', coords.x, coords.y);
        } else if (modWave === 2) {
            const type = Math.random() < 0.7 ? 'normal' : 'dasher';
            spawnEnemy(type, coords.x, coords.y);
        } else if (modWave >= 3) {
            const rand = Math.random();
            let type = 'normal';
            if (rand < 0.4) type = 'normal';
            else if (rand < 0.65) type = 'dasher';
            else if (rand < 0.85) type = 'tank';
            else type = 'shooter';
            spawnEnemy(type, coords.x, coords.y);
        }
    }
};

const keys = {};
window.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (e.key === 'r' || e.key === 'R') {
        if (!isReloading && ammo < maxAmmo && !isPaused) {
            isReloading = true;
            setTimeout(() => {
                if (!isPaused) {
                    ammo = maxAmmo;
                    isReloading = false;
                }
            }, 1800);
        }
    }
    if (e.key === 'f' || e.key === 'F') {
        if (upgrades.katanaTier > 0 && katanaCooldown <= 0 && startScreen.classList.contains('hidden') && !isPaused) {
            if (upgrades.katanaTier >= 2) {
                katanaParryActive = true;
                katanaCooldown = upgrades.katanaTier >= 3 ? 120 : 90;
                const windowTime = upgrades.katanaTier >= 3 ? 700 : 500;
                setTimeout(() => {
                    katanaParryActive = false;
                }, windowTime);
            } else {
                let katanaDgp = 2;
                katanaCooldown = 45;
                const aimAngle = Math.atan2(mouseY - (player.y + player.size / 2), mouseX - (player.x + player.size / 2));
                const slashArc = Math.PI / 4;
                
                katanaSlashes.push({
                    x: player.x + player.size/2,
                    y: player.y + player.size/2,
                    radius: 70,
                    angle: aimAngle,
                    arc: slashArc,
                    timer: 15
                });

                let hitCount = 0;
                enemies.forEach(enemy => {
                    const enemyX = enemy.x + enemy.size/2;
                    const enemyY = enemy.y + enemy.size/2;
                    const dist = Math.hypot(enemyX - (player.x + player.size/2), enemyY - (player.y + player.size/2));
                    if (dist <= 85) {
                        const enemyAngle = Math.atan2(enemyY - (player.y + player.size/2), enemyX - (player.x + player.size/2));
                        let angleDiff = enemyAngle - aimAngle;
                        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
                        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
                        
                        if (Math.abs(angleDiff) <= slashArc / 2) {
                            enemy.health -= katanaDgp;
                            hitCount++;
                        }
                    }
                });
                if (hitCount > 0) {
                    addDamagePopup(player.x + player.size/2, player.y - 10, katanaDgp);
                }

                for (let i = enemies.length - 1; i >= 0; i--) {
                    if (enemies[i].health <= 0) {
                        let enemy = enemies[i];
                        let reward = 10;
                        if (enemy.type === 'tank') reward = 40;
                        else if (enemy.type === 'dasher' || enemy.type === 'shooter') reward = 20;
                        enemies.splice(i, 1);
                        score += reward;
                        currencyDisplay.textContent = score;
                    }
                }
            }
        }
    }
});
window.addEventListener('keyup', (e) => keys[e.key] = false);

const update = () => {
    if (startScreen.classList.contains('hidden') && !isPaused) {
        if (isMouseDown) {
            shootProjectile();
        }

        if (invulnerableTimer > 0) {
            invulnerableTimer--;
        }

        if (katanaCooldown > 0) {
            katanaCooldown--;
        }

        handleWaves();

        if (upgrades.meteorsTier > 0 && !waveTransitionActive) {
            meteorTimer++;
            let maxCd = 600;
            if (upgrades.meteorsTier === 2) maxCd = 480;
            else if (upgrades.meteorsTier >= 3) maxCd = 300;

            if (meteorTimer >= maxCd) {
                meteorTimer = 0;
                if (enemies.length > 0) {
                    let nearest = enemies[0];
                    let minDist = Math.hypot(nearest.x - player.x, nearest.y - player.y);
                    enemies.forEach(e => {
                        const dist = Math.hypot(e.x - player.x, e.y - player.y);
                        if (dist < minDist) {
                            minDist = dist;
                            nearest = e;
                        }
                    });
                    
                    const targetX = nearest.x + nearest.size / 2;
                    const targetY = nearest.y + nearest.size / 2;

                    meteors.push({
                        x: targetX,
                        y: targetY,
                        radius: 40,
                        timer: 30
                    });

                    if (upgrades.meteorsTier >= 2) {
                        fires.push({
                            x: targetX,
                            y: targetY,
                            radius: 40,
                            duration: 180,
                            tickTimer: 0
                        });
                    }

                    if (upgrades.meteorsTier >= 3) {
                        for (let i = 0; i < 5; i++) {
                            const angle = (Math.PI * 2 / 5) * i;
                            const offsetDist = 25;
                            projectiles.push({
                                x: targetX + Math.cos(angle) * offsetDist,
                                y: targetY + Math.sin(angle) * offsetDist,
                                vx: Math.cos(angle) * 5,
                                vy: Math.sin(angle) * 5,
                                width: 8,
                                height: 8,
                                color: '#ff0'
                            });
                        }
                    }

                    let hitCount = 0;
                    enemies.forEach((enemy) => {
                        const dist = Math.hypot((enemy.x + enemy.size/2) - targetX, (enemy.y + enemy.size/2) - targetY);
                        if (dist <= 40) {
                            enemy.health -= 5;
                            hitCount++;
                        }
                    });

                    if (hitCount > 0) {
                        addDamagePopup(targetX, targetY - 20, 5);
                    }

                    for (let i = enemies.length - 1; i >= 0; i--) {
                        if (enemies[i].health <= 0) {
                            let enemy = enemies[i];
                            let reward = 10;
                            if (enemy.type === 'tank') reward = 40;
                            else if (enemy.type === 'dasher' || enemy.type === 'shooter') reward = 20;
                            enemies.splice(i, 1);
                            score += reward;
                            currencyDisplay.textContent = score;
                        }
                    }
                }
            }
        }

        if (upgrades.spikesTier > 0 && !waveTransitionActive) {
            spikesTimer++;
            let spikeCd = 300;
            if (upgrades.spikesTier === 2) spikeCd = 180;
            else if (upgrades.spikesTier >= 3) spikeCd = 180;

            if (spikesTimer >= spikeCd) {
                spikesTimer = 0;
                let maxHits = 3;
                let sDmg = 2;
                if (upgrades.spikesTier === 2) {
                    maxHits = 4;
                    sDmg = 2;
                } else if (upgrades.spikesTier >= 3) {
                    maxHits = 4;
                    sDmg = 2;
                }
                activeSpikes.push({
                    x: player.x + player.size/2,
                    y: player.y + player.size/2,
                    hitsLeft: maxHits,
                    damage: sDmg,
                    timer: 1800
                });
            }
        }

        activeSpikes.forEach((spike, sIdx) => {
            spike.timer--;
            enemies.forEach((enemy) => {
                const dist = Math.hypot((enemy.x + enemy.size/2) - spike.x, (enemy.y + enemy.size/2) - spike.y);
                if (dist <= enemy.size/2 + 10) {
                    enemy.health -= spike.damage;
                    addDamagePopup(spike.x, spike.y - 15, spike.damage);
                    spike.hitsLeft--;
                    if (upgrades.spikesTier >= 3) {
                        activePoisonTicks.push({
                            enemy: enemy,
                            duration: 120,
                            tickTimer: 0
                        });
                    }
                }
            });
            if (spike.hitsLeft <= 0 || spike.timer <= 0) {
                activeSpikes.splice(sIdx, 1);
            }
        });

        activePoisonTicks.forEach((pt, ptIdx) => {
            pt.duration--;
            pt.tickTimer++;
            if (pt.tickTimer >= 60) {
                pt.tickTimer = 0;
                if (enemies.includes(pt.enemy)) {
                    pt.enemy.health -= 1;
                    addDamagePopup(pt.enemy.x + pt.enemy.size/2, pt.enemy.y, 1);
                }
            }
            if (pt.duration <= 0) {
                activePoisonTicks.splice(ptIdx, 1);
            }
        });

        for (let i = enemies.length - 1; i >= 0; i--) {
            if (enemies[i].health <= 0) {
                let enemy = enemies[i];
                let reward = 10;
                if (enemy.type === 'tank') reward = 40;
                else if (enemy.type === 'dasher' || enemy.type === 'shooter') reward = 20;
                enemies.splice(i, 1);
                score += reward;
                currencyDisplay.textContent = score;
            }
        }

        meteors.forEach((m, idx) => {
            m.timer--;
            if (m.timer <= 0) meteors.splice(idx, 1);
        });

        katanaSlashes.forEach((k, idx) => {
            k.timer--;
            if (k.timer <= 0) katanaSlashes.splice(idx, 1);
        });

        electricArcs.forEach((ea, idx) => {
            ea.timer--;
            if (ea.timer <= 0) electricArcs.splice(idx, 1);
        });

        damagePopups.forEach((popup, idx) => {
            popup.timer--;
            popup.y += popup.vy;
            if (popup.timer <= 0) {
                damagePopups.splice(idx, 1);
            }
        });

        fires.forEach((f, idx) => {
            f.duration--;
            f.tickTimer++;
            if (f.tickTimer >= 60) {
                f.tickTimer = 0;
                let fireHitCount = 0;
                enemies.forEach((enemy) => {
                    const dist = Math.hypot((enemy.x + enemy.size/2) - f.x, (enemy.y + enemy.size/2) - f.y);
                    if (dist <= f.radius) {
                        enemy.health -= 1;
                        fireHitCount++;
                    }
                });

                if (fireHitCount > 0) {
                    addDamagePopup(f.x, f.y - 15, 1);
                }

                for (let i = enemies.length - 1; i >= 0; i--) {
                    if (enemies[i].health <= 0) {
                        let enemy = enemies[i];
                        let reward = 10;
                        if (enemy.type === 'tank') reward = 40;
                        else if (enemy.type === 'dasher' || enemy.type === 'shooter') reward = 20;
                        enemies.splice(i, 1);
                        score += reward;
                        currencyDisplay.textContent = score;
                    }
                }
            }
            if (f.duration <= 0) fires.splice(idx, 1);
        });

        if (bossActive && boss) {
            bossAttackTimer++;
            if (bossAttackTimer > 180) {
                bossAttackTimer = 0;
                const attackChoice = Math.floor(Math.random() * 3) + 1;
                if (attackChoice === 1) {
                    for (let i = 0; i < 4; i++) {
                        spawnEnemy('normal', boss.x + boss.size / 2 + Math.random() * 80 - 40, boss.y + boss.size / 2 + Math.random() * 80 - 40);
                    }
                } else if (attackChoice === 2) {
                    for (let i = 0; i < 5; i++) {
                        spawnEnemy('dasher', boss.x + boss.size / 2 + Math.random() * 80 - 40, boss.y + boss.size / 2 + Math.random() * 80 - 40);
                    }
                } else if (attackChoice === 3) {
                    for (let i = 0; i < 2; i++) {
                        spawnEnemy('tank', boss.x + boss.size / 2 + Math.random() * 80 - 40, boss.y + boss.size / 2 + Math.random() * 80 - 40);
                    }
                }
            }
            const angle = Math.atan2(player.y - boss.y, player.x - boss.x);
            boss.x += Math.cos(angle) * boss.speed;
            boss.y += Math.sin(angle) * boss.speed;

            if (
                player.x < boss.x + boss.size &&
                player.x + player.size > boss.x &&
                player.y < boss.y + boss.size &&
                player.y + player.size > boss.y
            ) {
                if (invulnerableTimer === 0) {
                    if (katanaParryActive) {
                        let parryDmg = upgrades.katanaTier >= 3 ? 3 : 2;
                        boss.health -= parryDmg;
                        addDamagePopup(boss.x + boss.size/2, boss.y, parryDmg);
                        if (upgrades.katanaTier >= 3) {
                            health = Math.min(100, health + 1);
                            healthDisplay.textContent = health;
                            addDamagePopup(player.x + player.size/2, player.y - 20, '+1 HP');
                            enemies.forEach(other => {
                                const dist = Math.hypot((other.x + other.size/2) - (player.x + player.size/2), (other.y + other.size/2) - (player.y + player.size/2));
                                if (dist < 120) {
                                    const pAngle = Math.atan2(other.y - player.y, other.x - player.x);
                                    other.x += Math.cos(pAngle) * 50;
                                    other.y += Math.sin(pAngle) * 50;
                                }
                            });
                        }
                        katanaParryActive = false;
                    } else {
                        health -= 5;
                        healthDisplay.textContent = health;
                        invulnerableTimer = 60;
                        if (health <= 0) resetGame();
                    }
                }
            }
        }

        if (keys['ArrowUp'] || keys['w']) player.y -= player.speed;
        if (keys['ArrowDown'] || keys['s']) player.y += player.speed;
        if (keys['ArrowLeft'] || keys['a']) player.x -= player.speed;
        if (keys['ArrowRight'] || keys['d']) player.x += player.speed;

        if (player.x < 0) player.x = 0;
        if (player.x > canvas.width - player.size) player.x = canvas.width - player.size;
        if (player.y < 0) player.y = 0;
        if (player.y > canvas.height - player.size) player.y = canvas.height - player.size;

        projectiles.forEach((p, pIndex) => {
            p.x += p.vx;
            p.y += p.vy;
            if (p.x < 0 || p.x > canvas.width || p.y < 0 || p.y > canvas.height) {
                projectiles.splice(pIndex, 1);
            }
        });

        enemyProjectiles.forEach((ep, epIndex) => {
            ep.x += ep.vx;
            ep.y += ep.vy;
            if (ep.x < 0 || ep.x > canvas.width || ep.y < 0 || ep.y > canvas.height) {
                enemyProjectiles.splice(epIndex, 1);
            } else if (
                player.x < ep.x + ep.width &&
                player.x + player.size > ep.x &&
                player.y < ep.y + ep.height &&
                player.y + player.size > ep.y
            ) {
                enemyProjectiles.splice(epIndex, 1);
                if (invulnerableTimer === 0) {
                    if (katanaParryActive) {
                        let parryDmg = upgrades.katanaTier >= 3 ? 3 : 2;
                        let shooter = ep.shooter;
                        if (shooter && enemies.includes(shooter)) {
                            shooter.health -= parryDmg;
                            addDamagePopup(shooter.x + shooter.size/2, shooter.y, parryDmg);
                            if (shooter.health <= 0) {
                                const sIdx = enemies.indexOf(shooter);
                                if (sIdx > -1) {
                                    enemies.splice(sIdx, 1);
                                    score += 20;
                                    currencyDisplay.textContent = score;
                                }
                            }
                        }
                        if (upgrades.katanaTier >= 3) {
                            health = Math.min(100, health + 1);
                            healthDisplay.textContent = health;
                            addDamagePopup(player.x + player.size/2, player.y - 20, '+1 HP');
                            enemies.forEach(other => {
                                const dist = Math.hypot((other.x + other.size/2) - (player.x + player.size/2), (other.y + other.size/2) - (player.y + player.size/2));
                                if (dist < 120) {
                                    const pAngle = Math.atan2(other.y - player.y, other.x - player.x);
                                    other.x += Math.cos(pAngle) * 50;
                                    other.y += Math.sin(pAngle) * 50;
                                }
                            });
                        }
                        katanaParryActive = false;
                    } else {
                        health -= 5;
                        healthDisplay.textContent = health;
                        invulnerableTimer = 60;
                        if (health <= 0) resetGame();
                    }
                }
            }
        });

        if (bossActive && boss) {
            projectiles.forEach((p, pIndex) => {
                if (
                    p.x < boss.x + boss.size &&
                    p.x + p.width > boss.x &&
                    p.y < boss.y + boss.size &&
                    p.y + p.height > boss.y
                ) {
                    projectiles.splice(pIndex, 1);
                    boss.health--;
                    addDamagePopup(boss.x + boss.size/2, boss.y, 1);
                    if (boss.health <= 0) {
                        bossActive = false;
                        boss = null;
                        score += 500;
                        currencyDisplay.textContent = score;
                        waveTransitionActive = true;
                        transitionCountdown = 3;
                        countdownTimer = 0;
                        enemiesSpawnedThisWave = 0;
                        currentWave++;
                        activeSpikes.length = 0;
                    }
                }
            });
        }

        enemies.forEach((enemy, eIndex) => {
            if (enemy.type === 'dasher') {
                enemy.timer++;
                if (enemy.state === 'pausing') {
                    if (enemy.timer > 60) {
                        const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
                        const dashDistance = canvas.width / 2;
                        enemy.dashTargetX = enemy.x + Math.cos(angle) * dashDistance;
                        enemy.dashTargetY = enemy.y + Math.sin(angle) * dashDistance;
                        enemy.state = 'dashing';
                        enemy.timer = 0;
                    }
                } else if (enemy.state === 'dashing') {
                    const dx = enemy.dashTargetX - enemy.x;
                    const dy = enemy.dashTargetY - enemy.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < enemy.speed) {
                        enemy.x = enemy.dashTargetX;
                        enemy.y = enemy.dashTargetY;
                        enemy.state = 'pausing';
                        enemy.timer = 0;
                    } else {
                        enemy.x += (dx / dist) * enemy.speed;
                        enemy.y += (dy / dist) * enemy.speed;
                    }
                }
            } else if (enemy.type === 'shooter') {
                const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
                const distToPlayer = Math.hypot(player.x - enemy.x, player.y - enemy.y);
                if (distToPlayer < 220) {
                    enemy.x -= Math.cos(angle) * enemy.speed;
                    enemy.y -= Math.sin(angle) * enemy.speed;
                } else if (distToPlayer > 280) {
                    enemy.x += Math.cos(angle) * enemy.speed;
                    enemy.y += Math.sin(angle) * enemy.speed;
                }
                enemy.shootTimer++;
                if (enemy.shootTimer > 120) {
                    enemy.shootTimer = 0;
                    const shootAngle = Math.atan2((player.y + player.size/2) - (enemy.y + enemy.size/2), (player.x + player.size/2) - (enemy.x + enemy.size/2));
                    const eSpeed = 4;
                    enemyProjectiles.push({
                        x: enemy.x + enemy.size / 2,
                        y: enemy.y + enemy.size / 2,
                        vx: Math.cos(shootAngle) * eSpeed,
                        vy: Math.sin(shootAngle) * eSpeed,
                        width: 8,
                        height: 8,
                        shooter: enemy
                    });
                }
            } else {
                const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
                enemy.x += Math.cos(angle) * enemy.speed;
                enemy.y += Math.sin(angle) * enemy.speed;
            }

            if (
                player.x < enemy.x + enemy.size &&
                player.x + player.size > enemy.x &&
                player.y < enemy.y + enemy.size &&
                player.y + player.size > enemy.y
            ) {
                if (invulnerableTimer === 0) {
                    if (katanaParryActive) {
                        let parryDmg = upgrades.katanaTier >= 3 ? 3 : 2;
                        enemy.health -= parryDmg;
                        addDamagePopup(enemy.x + enemy.size/2, enemy.y, parryDmg);
                        if (upgrades.katanaTier >= 3) {
                            health = Math.min(100, health + 1);
                            healthDisplay.textContent = health;
                            addDamagePopup(player.x + player.size/2, player.y - 20, '+1 HP');
                            enemies.forEach((other, oIdx) => {
                                if (oIdx !== eIndex) {
                                    const dist = Math.hypot((other.x + other.size/2) - (player.x + player.size/2), (other.y + other.size/2) - (player.y + player.size/2));
                                    if (dist < 120) {
                                        const pAngle = Math.atan2(other.y - player.y, other.x - player.x);
                                        other.x += Math.cos(pAngle) * 50;
                                        other.y += Math.sin(pAngle) * 50;
                                    }
                                }
                            });
                        }
                        katanaParryActive = false;
                        if (enemy.health <= 0) {
                            let reward = enemy.type === 'tank' ? 40 : (enemy.type === 'dasher' || enemy.type === 'shooter' ? 20 : 10);
                            enemies.splice(eIndex, 1);
                            score += reward;
                            currencyDisplay.textContent = score;
                        }
                    } else {
                        health -= 5;
                        healthDisplay.textContent = health;
                        invulnerableTimer = 60;
                        if (health <= 0) {
                            resetGame();
                        }
                    }
                }
            }
            
            projectiles.forEach((p, pIndex) => {
                if (
                    p.x < enemy.x + enemy.size &&
                    p.x + p.width > enemy.x &&
                    p.y < enemy.y + enemy.size &&
                    p.y + p.height > enemy.y
                ) {
                    projectiles.splice(pIndex, 1);
                    
                    enemy.health--;
                    addDamagePopup(enemy.x + enemy.size/2, enemy.y, 1);

                    if (p.onHit) {
                        p.onHit(enemy.x + enemy.size/2, enemy.y + enemy.size/2, enemy);
                    }

                    if (enemy.health <= 0) {
                        let reward = 10;
                        if (enemy.type === 'tank') {
                            reward = 40;
                        } else if (enemy.type === 'dasher' || enemy.type === 'shooter') {
                            reward = 20;
                        } else if (enemy.type === 'normal') {
                            reward = 10;
                        }
                        enemies.splice(eIndex, 1);
                        score += reward;
                        currencyDisplay.textContent = score;
                    }
                }
            });
        });
    }
};

const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#0ff';
    ctx.font = '16px sans-serif';
    if (bossActive) {
        ctx.fillText(`BOSS FIGHT - HP: ${boss.health}/${boss.maxHealth}`, 20, 30);
    } else if (waveTransitionActive) {
        ctx.fillText(`WAVE ${currentWave} COMPLETE`, 20, 30);
        ctx.fillStyle = '#ff0';
        ctx.font = '20px sans-serif';
        ctx.fillText(`New wave starting in ${transitionCountdown}...`, canvas.width - 240, 40);
    } else {
        ctx.fillText(`WAVE: ${currentWave}`, 20, 30);
    }
    
    if (upgrades.meteorsTier > 0) {
        let maxCd = 600;
        if (upgrades.meteorsTier === 2) maxCd = 480;
        else if (upgrades.meteorsTier >= 3) maxCd = 300;
        const secondsLeft = waveTransitionActive ? 'Paused' : `${Math.max(0, Math.ceil((maxCd - meteorTimer) / 60))}s`;
        ctx.fillStyle = '#ff4500';
        ctx.font = '14px sans-serif';
        ctx.fillText(`Meteor CD: ${secondsLeft}`, canvas.width - 130, 30);
    }

    if (upgrades.spikesTier > 0) {
        let spikeCd = upgrades.spikesTier >= 2 ? 180 : 300;
        const spikesSec = waveTransitionActive ? 'Paused' : `${Math.max(0, Math.ceil((spikeCd - spikesTimer) / 60))}s`;
        ctx.fillStyle = '#aaa';
        ctx.font = '14px sans-serif';
        ctx.fillText(`Spikes CD: ${spikesSec}`, canvas.width - 130, 50);
    }

    if (upgrades.katanaTier > 0) {
        const katanaSec = katanaCooldown <= 0 ? 'Ready' : `${Math.ceil(katanaCooldown / 60)}s`;
        ctx.fillStyle = '#fff';
        ctx.font = '14px sans-serif';
        ctx.fillText(`Katana CD: ${katanaSec}`, canvas.width - 130, 70);
    }

    activeSpikes.forEach(s => {
        ctx.fillStyle = '#aaa';
        ctx.beginPath();
        ctx.arc(s.x, s.y, 10, 0, Math.PI * 2);
        ctx.fill();
    });
    
    fires.forEach(f => {
        ctx.fillStyle = 'rgba(255, 140, 0, 0.3)';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();
    });

    meteors.forEach(m => {
        ctx.fillStyle = 'rgba(255, 69, 0, 0.4)';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fill();
    });

    katanaSlashes.forEach(k => {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(k.x, k.y, k.radius, k.angle - k.arc / 2, k.angle + k.arc / 2);
        ctx.stroke();
    });

    electricArcs.forEach(ea => {
        ctx.strokeStyle = '#ffff00';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ea.x1, ea.y1);
        ctx.lineTo(ea.x2, ea.y2);
        ctx.stroke();
    });

    if (invulnerableTimer > 0 && Math.floor(invulnerableTimer / 5) % 2 === 0) {
        ctx.fillStyle = '#ff0';
    } else {
        ctx.fillStyle = '#fff';
    }
    ctx.fillRect(player.x, player.y, player.size, player.size);

    if (katanaParryActive) {
        ctx.strokeStyle = '#00ffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(player.x + player.size/2, player.y + player.size/2, player.size + 10, 0, Math.PI * 2);
        ctx.stroke();
    }

    ctx.fillStyle = isReloading ? '#ff4444' : '#00ffcc';
    ctx.font = '14px sans-serif';
    ctx.fillText(isReloading ? 'RELOADING...' : `AMMO: ${ammo}/6`, player.x - 10, player.y - 10);

    projectiles.forEach(p => {
        ctx.fillStyle = p.color || '#ff0';
        ctx.fillRect(p.x, p.y, p.width, p.height);
    });

    enemyProjectiles.forEach(ep => {
        ctx.fillStyle = '#da70d6';
        ctx.fillRect(ep.x, ep.y, ep.width, ep.height);
    });

    damagePopups.forEach(popup => {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText(popup.text, popup.x, popup.y);
    });

    if (bossActive && boss) {
        ctx.fillStyle = '#ff00ff';
        ctx.beginPath();
        ctx.arc(boss.x + boss.size / 2, boss.y + boss.size / 2, boss.size / 2, 0, Math.PI * 2);
        ctx.fill();
    }

    enemies.forEach(enemy => {
        if (enemy.type === 'tank') {
            ctx.fillStyle = '#4caf50';
        } else if (enemy.type === 'shooter') {
            ctx.fillStyle = '#9c27b0';
        } else if (enemy.type === 'dasher') {
            ctx.fillStyle = '#2196f3';
            if (enemy.state === 'pausing') {
                const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
                const dashDist = canvas.width / 2;
                const targetX = enemy.x + enemy.size / 2 + Math.cos(angle) * dashDist;
                const targetY = enemy.y + enemy.size / 2 + Math.sin(angle) * dashDist;
                
                ctx.strokeStyle = 'rgba(255, 100, 100, 0.5)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(enemy.x + enemy.size / 2, enemy.y + enemy.size / 2);
                ctx.lineTo(targetX, targetY);
                ctx.stroke();

                ctx.strokeStyle = '#ff4444';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(targetX, targetY, 6, 0, Math.PI * 2);
                ctx.stroke();
            }
        } else {
            ctx.fillStyle = '#ff4444';
        }
        ctx.fillRect(enemy.x, enemy.y, enemy.size, enemy.size);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(enemy.health, enemy.x + enemy.size / 2, enemy.y + enemy.size / 2);
    });
};

let animationId;
const loop = () => {
    update();
    draw();
    animationId = requestAnimationFrame(loop);
};

loop();

