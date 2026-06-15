const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;

const BIRD_X = 80;
const GRAVITY = 0.5;
const JUMP_FORCE = -8;
const PIPE_W = 60;
const PIPE_GAP = 150;
const PIPE_SPEED = 2.5;
const PIPE_SPAWN_INTERVAL = 100;

let bird, pipes, score, frame, bestScore, gameState;

const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const scoreDisplay = document.getElementById('scoreDisplay');
const finalScore = document.getElementById('finalScore');
const bestScoreEl = document.getElementById('bestScore');

function resetGame() {
  bird = { y: H / 2, vy: 0, r: 12 };
  pipes = [];
  score = 0;
  frame = 0;
  scoreDisplay.textContent = '0';
  bestScore = parseInt(localStorage.getItem('flappyBest') || '0');
  bestScoreEl.textContent = bestScore;
}

function drawBackground() {
  ctx.fillStyle = '#70c5ce';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#5eaf38';
  ctx.fillRect(0, H - 60, W, 60);
  ctx.fillStyle = '#4a8c2a';
  ctx.fillRect(0, H - 60, W, 6);

  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.05 + Math.sin(i + frame * 0.02) * 0.03})`;
    ctx.beginPath();
    ctx.arc(40 + i * 80, 80 + Math.sin(i + frame * 0.01) * 30, 25, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBird() {
  const bx = BIRD_X;
  const by = bird.y;

  ctx.save();
  ctx.translate(bx, by);
  const angle = Math.min(Math.max(bird.vy * 0.08, -0.5), 0.8);
  ctx.rotate(angle);

  ctx.fillStyle = '#f5c842';
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e8a020';
  ctx.beginPath();
  ctx.ellipse(2, 4, 8, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'white';
  ctx.beginPath();
  ctx.arc(8, -4, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(10, -4, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e85d3a';
  ctx.beginPath();
  ctx.moveTo(16, 1);
  ctx.lineTo(26, 3);
  ctx.lineTo(16, 7);
  ctx.fill();

  ctx.fillStyle = '#f5c842';
  ctx.beginPath();
  ctx.ellipse(-6, 2, 6, 4, -0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#d4931e';
  ctx.beginPath();
  ctx.moveTo(-12, 8);
  ctx.lineTo(-4, 14);
  ctx.lineTo(-8, 8);
  ctx.fill();

  ctx.restore();
}

function createPipe() {
  const minH = 60;
  const maxH = H - PIPE_GAP - minH;
  const topH = Math.floor(Math.random() * (maxH - minH + 1)) + minH;
  pipes.push({
    x: W,
    topH,
    bottomY: topH + PIPE_GAP,
    scored: false,
  });
}

function drawPipe(p) {
  const gradientTop = ctx.createLinearGradient(p.x, 0, p.x + PIPE_W, 0);
  gradientTop.addColorStop(0, '#73bf2e');
  gradientTop.addColorStop(0.5, '#8ed945');
  gradientTop.addColorStop(1, '#5e9e20');
  ctx.fillStyle = gradientTop;
  ctx.fillRect(p.x, 0, PIPE_W, p.topH);

  ctx.fillStyle = '#5e9e20';
  ctx.fillRect(p.x - 4, p.topH - 20, PIPE_W + 8, 20);

  const gradientBottom = ctx.createLinearGradient(p.x, 0, p.x + PIPE_W, 0);
  gradientBottom.addColorStop(0, '#73bf2e');
  gradientBottom.addColorStop(0.5, '#8ed945');
  gradientBottom.addColorStop(1, '#5e9e20');
  ctx.fillStyle = gradientBottom;
  ctx.fillRect(p.x, p.bottomY, PIPE_W, H - p.bottomY);

  ctx.fillStyle = '#5e9e20';
  ctx.fillRect(p.x - 4, p.bottomY, PIPE_W + 8, 20);
}

function drawGround() {
  ctx.fillStyle = '#5eaf38';
  ctx.fillRect(0, H - 40, W, 40);
  ctx.fillStyle = '#4a8c2a';
  ctx.fillRect(0, H - 40, W, 4);

  for (let i = 0; i < W / 20 + 2; i++) {
    const x = (i * 20 - (frame * PIPE_SPEED * 0.5) % 20);
    ctx.fillStyle = '#4a8c2a';
    ctx.fillRect(x, H - 38, 10, 2);
    ctx.fillRect(x + 10, H - 30, 10, 2);
    ctx.fillRect(x, H - 22, 10, 2);
  }
}

function checkCollision() {
  const bx = BIRD_X;
  const by = bird.y;
  const br = bird.r;

  if (by + br > H - 40 || by - br < 0) return true;

  for (const p of pipes) {
    if (bx + br > p.x && bx - br < p.x + PIPE_W) {
      if (by - br < p.topH || by + br > p.bottomY) return true;
      if (bx + br > p.x + PIPE_W + 4) continue;
    }
  }
  return false;
}

function update() {
  bird.vy += GRAVITY;
  bird.y += bird.vy;

  if (frame % PIPE_SPAWN_INTERVAL === 0) createPipe();

  for (let i = pipes.length - 1; i >= 0; i--) {
    pipes[i].x -= PIPE_SPEED;
    if (pipes[i].x + PIPE_W < 0) {
      pipes.splice(i, 1);
      continue;
    }
    if (!pipes[i].scored && pipes[i].x + PIPE_W < BIRD_X) {
      pipes[i].scored = true;
      score++;
      scoreDisplay.textContent = score;
    }
  }

  if (checkCollision()) {
    gameState = 'over';
    finalScore.textContent = score;
    if (score > parseInt(localStorage.getItem('flappyBest') || '0')) {
      localStorage.setItem('flappyBest', score);
      bestScore = score;
    }
    bestScoreEl.textContent = bestScore;
    gameOverScreen.classList.remove('hidden');
    scoreDisplay.classList.add('hidden');
  }
}

function draw() {
  drawBackground();
  for (const p of pipes) drawPipe(p);
  drawBird();
  drawGround();
}

function gameLoop() {
  if (gameState === 'playing') {
    update();
    draw();
  } else if (gameState === 'idle') {
    bird.y = H / 2 + Math.sin(frame * 0.03) * 8;
    drawBackground();
    drawBird();
    drawGround();
  } else if (gameState === 'over') {
    draw();
  }
  frame++;
  requestAnimationFrame(gameLoop);
}

function jump() {
  if (gameState === 'idle' || gameState === 'over') {
    bird.y = H / 2;
    bird.vy = 0;
    pipes = [];
    score = 0;
    scoreDisplay.textContent = '0';
    frame = 0;
    gameState = 'playing';
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    scoreDisplay.classList.remove('hidden');
  }
  if (gameState === 'playing') {
    bird.vy = JUMP_FORCE;
  }
}

document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    jump();
  }
});

canvas.addEventListener('click', jump);

resetGame();
gameState = 'idle';
gameLoop();
