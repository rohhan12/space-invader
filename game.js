const canvas = document.getElementById('myCanvas');
const ctx = canvas.getContext('2d');

const images = {
    rapidFire: new Image(),
    multiShot: new Image(),
    extraLife: new Image()
};

images.rapidFire.src = 'images/rapid-fire.png';
images.multiShot.src = 'images/multi-shot.png';
images.extraLife.src = 'images/extra-life.png';

const DIFFICULTIES = {
    easy: { 
        alienSpeed: 1, 
        shootChance: 0.003, 
        alienRows: 3, 
        alienCols: 8 
    },
    medium: { 
        alienSpeed: 1.5, 
        shootChance: 0.005, 
        alienRows: 3, 
        alienCols: 9
    },
    hard: { 
        alienSpeed: 2.3, 
        shootChance: 0.007, 
        alienRows: 3, 
        alienCols: 9 
    }
};

let game = {
    player: { x: 375, y: 540, lives: 3, speed: 6 },
    aliens: [],
    bullets: [],
    alienBullets: [],
    powerUps: [],
    particles: [],
    score: 0,
    highScore: parseInt(localStorage.getItem('highScore')) || 0,
    aliensDestroyed: 0,
    started: false,
    paused: false,
    alienDir: 1,
    shootCooldown: 0,
    rapidFire: false,
    multiShot: false,
    difficulty: 'medium',
    keys: {}
};

const $ = id => document.getElementById(id);
$('highScore').textContent = game.highScore;

document.querySelectorAll('.difficulty-button').forEach(btn => {
    btn.onclick = function() {
        document.querySelectorAll('.difficulty-button').forEach(b => b.classList.remove('selected'));
        this.classList.add('selected');
        game.difficulty = this.dataset.difficulty || 'medium';

        if (!game.started) {
            createAliens();
            draw();
        }
    };
});

function setupGame() {
    game.player = { x: 375, y: 540, lives: 3, speed: 6 };
    game.bullets = [];
    game.alienBullets = [];
    game.powerUps = [];
    game.particles = [];
    game.score = 0;
    game.aliensDestroyed = 0;
    game.paused = false;
    game.rapidFire = false;
    game.multiShot = false;
    game.shootCooldown = 0;
    
    createAliens();
    updateUI();
}

function createAliens() {
    game.aliens = [];
    game.alienDir = 1;

    const settings = DIFFICULTIES[game.difficulty];
    const startX = 80;
    const startY = 60;
    const gap = 70;
    const size = 40;
    const alienRows = [
        { type: "boss",  health: 3, points: 50 },
        { type: "elite", health: 2, points: 25 }
    ];

    for (let row = 0; row < settings.alienRows; row++) {
        for (let col = 0; col < settings.alienCols; col++) {
            let alienData = { type: "normal", health: 1, points: 10 };
            if (row < alienRows.length) {
                alienData = alienRows[row];
            }
            game.aliens.push({
                x: startX + col * gap,
                y: startY + row * gap,
                width: size,
                height: size,
                type: alienData.type,
                health: alienData.health,
                maxHealth: alienData.health,
                points: alienData.points,
                alive: true
            });
        }
    }
}

function drawSpaceShip() {
    const p = game.player;
    const centerX = p.x + 25;

    ctx.fillStyle = "green";
    ctx.beginPath();
    ctx.moveTo(centerX, p.y);
    ctx.lineTo(p.x, p.y + 40);
    ctx.lineTo(p.x + 50, p.y + 40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "green";
    ctx.stroke();

    ctx.fillStyle = "cyan";
    ctx.beginPath();
    ctx.arc(centerX, p.y + 15, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "green";
    ctx.fillRect(p.x - 10, p.y + 25, 15, 10);
    ctx.fillRect(p.x + 45, p.y + 25, 15, 10);
}


function drawAliens() {
    game.aliens.forEach(alien => {
        if (!alien.alive){ 
            return;
        }
        let color = alien.type === 'boss' ? 'purple' : alien.type === 'elite' ? 'orange' : 'red';
        
        ctx.fillStyle = color;
        ctx.fillRect(alien.x, alien.y, alien.width, alien.height);
        
        ctx.strokeStyle = 'black';
        ctx.lineWidth = 2;
        ctx.strokeRect(alien.x, alien.y, alien.width, alien.height);
        
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc(alien.x + 12, alien.y + 15, 4, 0, Math.PI * 2);
        ctx.arc(alien.x + 28, alien.y + 15, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(alien.x + 10, alien.y);
        ctx.lineTo(alien.x + 5, alien.y - 8);
        ctx.moveTo(alien.x + 30, alien.y);
        ctx.lineTo(alien.x + 35, alien.y - 8);
        ctx.stroke();
        
        if (alien.maxHealth > 1) {
            const healthPercent = alien.health / alien.maxHealth;
            ctx.fillStyle = 'red';
            ctx.fillRect(alien.x, alien.y - 8, alien.width, 4);
            ctx.fillStyle = 'green';
            ctx.fillRect(alien.x, alien.y - 8, alien.width * healthPercent, 4);
        }
    });
}

function drawBullets() {
    ctx.fillStyle = 'cyan';
    game.bullets.forEach(b => ctx.fillRect(b.x - 2, b.y, 4, 15));
    ctx.fillStyle = 'red';
    game.alienBullets.forEach(b => ctx.fillRect(b.x - 2, b.y, 4, 15));
}

function drawPowerUps() {
    game.powerUps.forEach(p => {
        const icon = images[p.type];  
        if (icon) {
            ctx.drawImage(icon, p.x - 15, p.y - 15, 30, 30);
        } 
    });
}

function drawParticles() {
    game.particles.forEach(p => {
        ctx.fillStyle = `rgba(255, 150, 0, ${p.life})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    });
}

function explosion(x, y, color) {
    for (let i = 0; i < 15; i++) {
        game.particles.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8,
            size: Math.random() * 3 + 2,
            color,
            life: 1
        });
    }
}

function update() {
    if (game.paused){ 
        return;
    }

    const player = game.player;
    const diff = DIFFICULTIES[game.difficulty];

    if ((game.keys.ArrowLeft || game.keys.Left) && player.x > 0){
        player.x -= player.speed;
    }
    if ((game.keys.ArrowRight || game.keys.Right) && player.x < 750){
        player.x += player.speed;
    }

    if (game.shootCooldown > 0){ 
        game.shootCooldown--;
    }

    const shootPressed = game.keys[' '] || game.keys.Space;
    if (shootPressed && !game.shootCooldown) {
        if (game.multiShot) {
            const center = player.x + 25;
            game.bullets.push(
                { x: center - 15, y: player.y },
                { x: center,     y: player.y },
                { x: center + 15, y: player.y }
            );
        } else {
            game.bullets.push({ x: player.x + 25, y: player.y });
        }
        game.shootCooldown = game.rapidFire ? 5 : 15;
    }

    game.bullets = game.bullets.filter(bullet => {
        bullet.y -= 8;
        return bullet.y > -20;
    });

    game.alienBullets = game.alienBullets.filter(b => {
        b.y += 4;
        const hit = b.y > player.y && b.y < player.y + 40 && b.x > player.x && b.x < player.x + 50;

        if (hit) {
            player.lives--;
            updateUI();
            explosion(player.x + 25, player.y + 20, 'green');
            if (player.lives <= 0){ 
                endGame();
            }
            return false;
        }
        return b.y < 620;
    });

    let reachEdge = false;

    game.aliens.forEach(a => {
        if (!a.alive){ 
            return;
        }
        a.x += game.alienDir * diff.alienSpeed;

        if (a.x <= 0 || a.x >= 760){ 
            reachEdge = true;
        }
        if (Math.random() < diff.shootChance) {
            game.alienBullets.push({ x: a.x + 20, y: a.y + 40 });
        }
    });

    if (reachEdge) {
        game.alienDir *= -1;
        game.aliens.forEach(a => {
            a.y += 20;
            if (a.y >= 540 && a.alive) endGame();
        });
    }

    game.bullets = game.bullets.filter(b => {
        for (let alien of game.aliens) {
            if (!alien.alive) {
                continue;
            }
            const hit = b.x > alien.x && b.x < alien.x + 40 &&b.y > alien.y && b.y < alien.y + 40;

            if (hit) {
                alien.health--;
                if (alien.health <= 0) {
                    alien.alive = false;
                    game.score += alien.points;
                    game.aliensDestroyed++;
                    updateUI();
                    explosion(alien.x + 20, alien.y + 20, alien.type === 'boss' ? 'purple' : 'red');

                    if (Math.random() < 0.15) {
                        spawnPowerUp(alien.x + 20, alien.y + 20);
                    }
                }
                return false;
            }
        }
        return true;
    });

    game.powerUps = game.powerUps.filter(pw => {
        pw.y += 2;
        const grabbed = pw.y > player.y && pw.y < player.y + 40 &&pw.x > player.x && pw.x < player.x + 50;

        if (grabbed) {
            activatePowerUp(pw.type);
            return false;
        }
        return pw.y < 620;
    });

    game.particles = game.particles.filter(pt => {
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.life -= 0.02;
        return pt.life > 0;
    });

    if (game.aliens.length && game.aliens.every(a => !a.alive)) {
        showVictory();
    }
}


function spawnPowerUp(x, y) {
    const types = ['rapidFire', 'multiShot', 'extraLife'];
    const type = types[Math.floor(Math.random() * 3)];
    game.powerUps.push({ x, y, type });
}

function activatePowerUp(type) {
    if (type === 'extraLife') {
        game.player.lives++;
        updateUI();
    } else if (type === 'rapidFire') {
        game.rapidFire = true;
        setTimeout(() => game.rapidFire = false, 8000);
    } else {
        game.multiShot = true;
        setTimeout(() => game.multiShot = false, 10000);
    }
}

function draw() {
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, 800, 600);
    
   
    drawParticles();   
    drawAliens();     
    drawPowerUps();    
    drawBullets();     
    drawSpaceShip();     
}

function updateUI() {
    $('score').textContent = game.score;
    $('lives').textContent = game.player.lives;
    
    if (game.score > game.highScore) {
        game.highScore = game.score;
        $('highScore').textContent = game.highScore;
        localStorage.setItem('highScore', game.highScore);
    }
}

let loop;

window.startGameMenu = () => {
    $('start').style.display = 'none';
    startGame();
}

function startGame() {
    if (game.started) return;
    
    setupGame();
    game.started = true;
    $('gameOver').style.display = 'none';
    $('victory').style.display = 'none';
    $('pauseButton').disabled = false;
    
    if (loop) clearInterval(loop);
    loop = setInterval(() => {
        update();
        draw();
    }, 16);
}

function pauseGame() {
    if (!game.started){
        return;
    }
    game.paused = !game.paused;
    $('pauseButton').textContent = game.paused ? 'RESUME' : 'PAUSE';
}

function endGame() {
    clearInterval(loop);
    game.started = false;
    $('pauseButton').disabled = true;

    $('finalScore').textContent = game.score;
    $('aliensDestroyed').textContent = game.aliensDestroyed;
    $('finalHighScore').textContent = game.highScore;

    $('gameOver').style.display = 'block';
}

function showVictory() {
    clearInterval(loop);
    game.started = false;
    $('pauseButton').disabled = true;
    $('victoryScore').textContent = game.score;
    $('victoryAliens').textContent = game.aliensDestroyed;
    $('victory').style.display = 'block';
}

window.restartGame = () => {
    clearInterval(loop);
    game.started = false;
    $('gameOver').style.display = 'none';
    $('victory').style.display = 'none';
    startGame();
}

document.onkeydown = e => {
    game.keys[e.key] = true;
    game.keys[e.code] = true;
    
    if ((e.key === 'p' || e.key === 'P') && game.started) {
        pauseGame();
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Space'].includes(e.key)) {
        e.preventDefault();
    }
};

document.onkeyup = e => {
    game.keys[e.key] = false;
    game.keys[e.code] = false;
};

$('startButton').onclick = () => {
    $('start').style.display = 'block';
};

$('pauseButton').onclick = pauseGame;

$('restartButton').onclick = () => {
    clearInterval(loop);
    game.started = false;
    $('start').style.display = 'block';
};

$('start').style.display = 'block';