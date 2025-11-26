const canvas = document.getElementById('gameCanvas');
        const ctx = canvas.getContext('2d');

        // Game constants
        const PLAYER_WIDTH = 50;
        const PLAYER_HEIGHT = 40;
        const ALIEN_SIZE = 40;
        const BULLET_WIDTH = 4;
        const BULLET_HEIGHT = 15;
        const BULLET_SPEED = 8;
        const ALIEN_BULLET_SPEED = 4;

        // Difficulty settings
        const DIFFICULTIES = {
            easy: { alienSpeed: 1, shootChance: 0.003, alienRows: 3, alienCols: 8 },
            medium: { alienSpeed: 1.5, shootChance: 0.005, alienRows: 4, alienCols: 9 },
            hard: { alienSpeed: 2, shootChance: 0.008, alienRows: 5, alienCols: 10 }
        };

        // Game state
        let player = {
            x: canvas.width / 2 - PLAYER_WIDTH / 2,
            y: canvas.height - 60,
            width: PLAYER_WIDTH,
            height: PLAYER_HEIGHT,
            speed: 6,
            lives: 3
        };

        let aliens = [];
        let bullets = [];
        let alienBullets = [];
        let powerUps = [];
        let particles = [];
        let score = 0;
        let highScore = localStorage.getItem('spaceInvadersHighScore') || 0;
        let wave = 1;
        let aliensDestroyedCount = 0;
        let gameLoop = null;
        let gameStarted = false;
        let gamePaused = false;
        let keysPressed = {};
        let difficulty = 'medium';
        let alienSpeed = 1.5;
        let alienDirection = 1;
        let alienMoveDown = false;
        let shootCooldown = 0;
        let rapidFire = false;
        let multiShot = false;
        let powerUpTimers = {};

        // UI elements
        const scoreElement = document.getElementById('score');
        const highScoreElement = document.getElementById('highScore');
        const livesElement = document.getElementById('lives');
        const waveElement = document.getElementById('wave');
        const waveIndicator = document.getElementById('waveIndicator');
        const startBtn = document.getElementById('startBtn');
        const pauseBtn = document.getElementById('pauseBtn');
        const restartBtn = document.getElementById('restartBtn');
        const gameOverModal = document.getElementById('gameOverModal');
        const victoryModal = document.getElementById('victoryModal');
        const startModal = document.getElementById('startModal');

        highScoreElement.textContent = highScore;

        // Difficulty selection
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('selected'));
                this.classList.add('selected');
                difficulty = this.dataset.difficulty;
            });
        });

        // Initialize game
        function initGame() {
            player.x = canvas.width / 2 - PLAYER_WIDTH / 2;
            player.lives = 3;
            bullets = [];
            alienBullets = [];
            powerUps = [];
            particles = [];
            score = 0;
            wave = 1;
            aliensDestroyedCount = 0;
            gamePaused = false;
            rapidFire = false;
            multiShot = false;
            powerUpTimers = {};
            
            const settings = DIFFICULTIES[difficulty];
            alienSpeed = settings.alienSpeed;
            
            createAliens();
            updateUI();
            updateWaveIndicator();
        }

        // Create aliens
        function createAliens() {
            aliens = [];
            alienDirection = 1;
            alienMoveDown = false;
            
            const settings = DIFFICULTIES[difficulty];
            const rows = settings.alienRows;
            const cols = settings.alienCols;
            const startX = 80;
            const startY = 60;
            const spacing = 70;
            
            for (let row = 0; row < rows; row++) {
                for (let col = 0; col < cols; col++) {
                    let type = 'normal';
                    let health = 1;
                    let points = 10;
                    
                    // Boss aliens in top row
                    if (row === 0 && wave >= 2) {
                        type = 'boss';
                        health = 3;
                        points = 50;
                    }
                    // Elite aliens in second row
                    else if (row === 1 && wave >= 1) {
                        type = 'elite';
                        health = 2;
                        points = 25;
                    }
                    
                    aliens.push({
                        x: startX + col * spacing,
                        y: startY + row * spacing,
                        width: ALIEN_SIZE,
                        height: ALIEN_SIZE,
                        type: type,
                        health: health,
                        maxHealth: health,
                        points: points,
                        alive: true
                    });
                }
            }
        }

        // Draw player
        function drawPlayer() {
            // Ship body
            ctx.fillStyle = '#00ff00';
            ctx.beginPath();
            ctx.moveTo(player.x + player.width / 2, player.y);
            ctx.lineTo(player.x, player.y + player.height);
            ctx.lineTo(player.x + player.width, player.y + player.height);
            ctx.closePath();
            ctx.fill();
            
            ctx.strokeStyle = '#00aa00';
            ctx.lineWidth = 2;
            ctx.stroke();
            
            // Cockpit
            ctx.fillStyle = '#00ffff';
            ctx.beginPath();
            ctx.arc(player.x + player.width / 2, player.y + 15, 8, 0, Math.PI * 2);
            ctx.fill();
            
            // Wings
            ctx.fillStyle = '#00aa00';
            ctx.fillRect(player.x - 10, player.y + 25, 15, 10);
            ctx.fillRect(player.x + player.width - 5, player.y + 25, 15, 10);
        }

        // Draw aliens
        function drawAliens() {
            aliens.forEach(alien => {
                if (!alien.alive) return;
                
                let color = '#ff0000';
                if (alien.type === 'elite') color = '#ff8c00';
                if (alien.type === 'boss') color = '#8b00ff';
                
                // Alien body
                ctx.fillStyle = color;
                ctx.fillRect(alien.x, alien.y, alien.width, alien.height);
                
                ctx.strokeStyle = '#000';
                ctx.lineWidth = 2;
                ctx.strokeRect(alien.x, alien.y, alien.width, alien.height);
                
                // Eyes
                ctx.fillStyle = '#000';
                ctx.beginPath();
                ctx.arc(alien.x + 12, alien.y + 15, 4, 0, Math.PI * 2);
                ctx.arc(alien.x + 28, alien.y + 15, 4, 0, Math.PI * 2);
                ctx.fill();
                
                // Antennas
                ctx.strokeStyle = color;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(alien.x + 10, alien.y);
                ctx.lineTo(alien.x + 5, alien.y - 8);
                ctx.moveTo(alien.x + 30, alien.y);
                ctx.lineTo(alien.x + 35, alien.y - 8);
                ctx.stroke();
                
                // Health bar for elite/boss
                if (alien.maxHealth > 1) {
                    const healthPercent = alien.health / alien.maxHealth;
                    ctx.fillStyle = '#ff0000';
                    ctx.fillRect(alien.x, alien.y - 8, alien.width, 4);
                    ctx.fillStyle = '#00ff00';
                    ctx.fillRect(alien.x, alien.y - 8, alien.width * healthPercent, 4);
                }
            });
        }

        // Draw bullets
        function drawBullets() {
            // Player bullets
            ctx.fillStyle = '#00ffff';
            bullets.forEach(bullet => {
                ctx.fillRect(bullet.x - BULLET_WIDTH / 2, bullet.y, BULLET_WIDTH, BULLET_HEIGHT);
            });
            
            // Alien bullets
            ctx.fillStyle = '#ff0000';
            alienBullets.forEach(bullet => {
                ctx.fillRect(bullet.x - BULLET_WIDTH / 2, bullet.y, BULLET_WIDTH, BULLET_HEIGHT);
            });
        }

        // Draw power-ups
        function drawPowerUps() {
            powerUps.forEach(powerUp => {
                ctx.font = '30px Arial';
                ctx.fillText(powerUp.symbol, powerUp.x - 15, powerUp.y + 10);
            });
        }

        // Draw particles
        function drawParticles() {
            particles.forEach(particle => {
                ctx.fillStyle = particle.color;
                ctx.globalAlpha = particle.life;
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.globalAlpha = 1;
        }

        // Draw background stars
        function drawStars() {
            ctx.fillStyle = '#ffffff';
            for (let i = 0; i < 50; i++) {
                const x = (i * 123) % canvas.width;
                const y = (i * 456) % canvas.height;
                ctx.fillRect(x, y, 2, 2);
            }
        }

        // Create explosion particles
        function createExplosion(x, y, color) {
            for (let i = 0; i < 15; i++) {
                particles.push({
                    x: x,
                    y: y,
                    vx: (Math.random() - 0.5) * 8,
                    vy: (Math.random() - 0.5) * 8,
                    size: Math.random() * 3 + 2,
                    color: color,
                    life: 1
                });
            }
        }

        // Update game
        function update() {
            if (gamePaused) return;

            // Move player
            if (keysPressed['ArrowLeft'] && player.x > 0) {
                player.x -= player.speed;
            }
            if (keysPressed['ArrowRight'] && player.x < canvas.width - player.width) {
                player.x += player.speed;
            }

            // Shooting cooldown
            if (shootCooldown > 0) shootCooldown--;

            // Shoot
            if (keysPressed[' '] && shootCooldown === 0) {
                if (multiShot) {
                    bullets.push({ x: player.x + 10, y: player.y });
                    bullets.push({ x: player.x + player.width / 2, y: player.y });
                    bullets.push({ x: player.x + player.width - 10, y: player.y });
                } else {
                    bullets.push({ x: player.x + player.width / 2, y: player.y });
                }
                shootCooldown = rapidFire ? 5 : 15;
            }

            // Update bullets
            for (let i = bullets.length - 1; i >= 0; i--) {
                bullets[i].y -= BULLET_SPEED;
                if (bullets[i].y < 0) bullets.splice(i, 1);
            }

            // Update alien bullets
            for (let i = alienBullets.length - 1; i >= 0; i--) {
                alienBullets[i].y += ALIEN_BULLET_SPEED;
                
                // Check player hit
                if (alienBullets[i].y > player.y &&
                    alienBullets[i].y < player.y + player.height &&
                    alienBullets[i].x > player.x &&
                    alienBullets[i].x < player.x + player.width) {
                    
                    player.lives--;
                    updateUI();
                    createExplosion(player.x + player.width / 2, player.y + player.height / 2, '#00ff00');
                    alienBullets.splice(i, 1);
                    
                    if (player.lives <= 0) {
                        gameOver();
                    }
                    continue;
                }
                
                if (alienBullets[i].y > canvas.height) {
                    alienBullets.splice(i, 1);
                }
            }

            // Move aliens
            let hitEdge = false;
            aliens.forEach(alien => {
                if (!alien.alive) return;
                
                alien.x += alienDirection * alienSpeed;
                
                if (alien.x <= 0 || alien.x + alien.width >= canvas.width) {
                    hitEdge = true;
                }
                
                // Random shooting
                const settings = DIFFICULTIES[difficulty];
                if (Math.random() < settings.shootChance) {
                    alienBullets.push({
                        x: alien.x + alien.width / 2,
                        y: alien.y + alien.height
                    });
                }
            });

            if (hitEdge) {
                alienDirection *= -1;
                aliens.forEach(alien => {
                    alien.y += 20;
                    
                    // Check if aliens reached bottom
                    if (alien.y + alien.height >= player.y && alien.alive) {
                        gameOver();
                    }
                });
            }

            // Check bullet-alien collisions
            for (let i = bullets.length - 1; i >= 0; i--) {
                for (let j = aliens.length - 1; j >= 0; j--) {
                    const alien = aliens[j];
                    if (!alien.alive) continue;
                    
                    if (bullets[i].x > alien.x &&
                        bullets[i].x < alien.x + alien.width &&
                        bullets[i].y > alien.y &&
                        bullets[i].y < alien.y + alien.height) {
                        
                        alien.health--;
                        bullets.splice(i, 1);
                        
                        if (alien.health <= 0) {
                            alien.alive = false;
                            score += alien.points;
                            aliensDestroyedCount++;
                            updateUI();
                            createExplosion(alien.x + alien.width / 2, alien.y + alien.height / 2, alien.type === 'boss' ? '#8b00ff' : '#ff0000');
                            
                            // Spawn power-up chance
                            if (Math.random() < 0.15) {
                                spawnPowerUp(alien.x + alien.width / 2, alien.y + alien.height / 2);
                            }
                        }
                        break;
                    }
                }
            }

            // Update power-ups
            for (let i = powerUps.length - 1; i >= 0; i--) {
                const powerUp = powerUps[i];
                powerUp.y += 2;
                
                // Check collection
                if (powerUp.y > player.y &&
                    powerUp.y < player.y + player.height &&
                    powerUp.x > player.x &&
                    powerUp.x < player.x + player.width) {
                    
                    activatePowerUp(powerUp.type);
                    powerUps.splice(i, 1);
                } else if (powerUp.y > canvas.height) {
                    powerUps.splice(i, 1);
                }
            }

            // Update particles
            for (let i = particles.length - 1; i >= 0; i--) {
                particles[i].x += particles[i].vx;
                particles[i].y += particles[i].vy;
                particles[i].life -= 0.02;
                
                if (particles[i].life <= 0) {
                    particles.splice(i, 1);
                }
            }

            // Check wave complete
            if (aliens.every(alien => !alien.alive)) {
                if (wave >= 5) {
                    victory();
                } else {
                    nextWave();
                }
            }
        }

        // Spawn power-up
        function spawnPowerUp(x, y) {
            const types = [
                { type: 'rapidFire', symbol: '🔫' },
                { type: 'multiShot', symbol: '💥' },
                { type: 'extraLife', symbol: '❤️' }
            ];
            const powerUp = types[Math.floor(Math.random() * types.length)];
            powerUps.push({ x: x, y: y, type: powerUp.type, symbol: powerUp.symbol });
        }

        // Activate power-up
        function activatePowerUp(type) {
            if (type === 'extraLife') {
                player.lives++;
                updateUI();
            } else if (type === 'rapidFire') {
                rapidFire = true;
                clearTimeout(powerUpTimers.rapidFire);
                powerUpTimers.rapidFire = setTimeout(() => { rapidFire = false; }, 8000);
            } else if (type === 'multiShot') {
                multiShot = true;
                clearTimeout(powerUpTimers.multiShot);
                powerUpTimers.multiShot = setTimeout(() => { multiShot = false; }, 10000);
            }
        }

        // Next wave
        function nextWave() {
            wave++;
            alienSpeed += 0.3;
            waveIndicator.textContent = `WAVE ${wave} - GET READY!`;
            setTimeout(() => {
                createAliens();
                updateUI();
            }, 2000);
        }

        // Draw everything
        function draw() {
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            drawStars();
            drawParticles();
            drawAliens();
            drawPowerUps();
            drawBullets();
            drawPlayer();
        }

        // Game loop
        function gameUpdate() {
            update();
            draw();
        }

        // Update UI
        function updateUI() {
            scoreElement.textContent = score;
            livesElement.textContent = player.lives;
            waveElement.textContent = wave;
            
            if (score > highScore) {
                highScore = score;
                highScoreElement.textContent = highScore;
                localStorage.setItem('spaceInvadersHighScore', highScore);
            }
        }

        // Update wave indicator
        function updateWaveIndicator() {
            waveIndicator.textContent = `WAVE ${wave} - GET READY!`;
        }

        // Start game from menu
        function startGameFromMenu() {
            startModal.style.display = 'none';
            startGame();
        }

        // Start game
        function startGame() {
            if (gameStarted) return;
            
            initGame();
            gameStarted = true;
            gameOverModal.style.display = 'none';
            victoryModal.style.display = 'none';
            pauseBtn.disabled = false;
            
            gameLoop = setInterval(gameUpdate, 1000 / 60);
        }

        // Pause game
        function pauseGame() {
            if (!gameStarted) return;
            gamePaused = !gamePaused;
            pauseBtn.textContent = gamePaused ? 'RESUME' : 'PAUSE';
        }

        // Game over
        function gameOver() {
            clearInterval(gameLoop);
            gameStarted = false;
            pauseBtn.disabled = true;
            
            document.getElementById('finalScore').textContent = score;
            document.getElementById('finalWave').textContent = wave;
            document.getElementById('aliensDestroyed').textContent = aliensDestroyedCount;
            document.getElementById('finalHighScore').textContent = highScore;
            gameOverModal.style.display = 'block';
        }

        // Victory
        function victory() {
            clearInterval(gameLoop);
            gameStarted = false;
            pauseBtn.disabled = true;
            
            document.getElementById('victoryScore').textContent = score;
            document.getElementById('victoryAliens').textContent = aliensDestroyedCount;
            victoryModal.style.display = 'block';
        }

        // Restart game
        function restartGame() {
            clearInterval(gameLoop);
            gameStarted = false;
            gameOverModal.style.display = 'none';
            victoryModal.style.display = 'none';
            startGame();
        }

        // Keyboard controls
        document.addEventListener('keydown', (e) => {
            keysPressed[e.key] = true;
            
            if (e.key === 'p' && gameStarted) {
                pauseGame();
            }
            
            // Prevent page scrolling
            if(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
                e.preventDefault();
            }
        });

        document.addEventListener('keyup', (e) => {
            keysPressed[e.key] = false;
        });

        // Button listeners
        startBtn.addEventListener('click', () => {
            startModal.style.display = 'block';
        });
        pauseBtn.addEventListener('click', pauseGame);
        restartBtn.addEventListener('click', restartGame);

        // Show start modal
        startModal.style.display = 'block';