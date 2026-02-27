// ============================================
// game.js - メインゲームループ
// ============================================

const canvas = document.getElementById('game-canvas');
const renderer = new Renderer(canvas);
const passengers = new PassengerSystem();

// Game state
const state = {
  speed: 0,
  maxSpeed: 120,
  distance: 0,
  steering: 0,
  raining: true,
  phase: 'title', // title, playing
  fare: 0,
  trafficLight: { z: 400, state: 'green', timer: 0 },
};

// Input state
const keys = {};
document.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Space') {
    e.preventDefault();
    handleSpacePress();
  }
});
document.addEventListener('keyup', e => { keys[e.code] = false; });

// Touch controls for mobile
let touchStartX = 0;
let touchActive = false;
document.addEventListener('touchstart', e => {
  touchStartX = e.touches[0].clientX;
  touchActive = true;
  // Double tap for space
  const now = Date.now();
  if (now - lastTap < 300) {
    handleSpacePress();
  }
  lastTap = now;
});
document.addEventListener('touchmove', e => {
  if (!touchActive) return;
  const dx = e.touches[0].clientX - touchStartX;
  state.steering = Math.max(-50, Math.min(50, dx * 0.5));
});
document.addEventListener('touchend', () => {
  touchActive = false;
});
let lastTap = 0;

// UI Elements
const fareDisplay = document.getElementById('fare-display');
const fareAmount = document.getElementById('fare-amount');
const speedDisplay = document.getElementById('speed-display');
const speedVal = document.getElementById('speed-val');
const messageBox = document.getElementById('message-box');
const destHud = document.getElementById('destination-hud');
const destName = document.getElementById('dest-name');
const destDist = document.getElementById('dest-dist');
const controlsHint = document.getElementById('controls-hint');
const titleScreen = document.getElementById('title-screen');

let messageTimeout = null;

function showMessage(html, duration) {
  messageBox.innerHTML = html;
  messageBox.classList.add('visible');
  if (messageTimeout) clearTimeout(messageTimeout);
  if (duration > 0) {
    messageTimeout = setTimeout(() => {
      messageBox.classList.remove('visible');
    }, duration);
  }
}

function handleSpacePress() {
  if (state.phase !== 'playing') return;

  // Try to pick up waiting passenger
  if (passengers.waitingPassenger) {
    const success = passengers.pickupPassenger(state, showMessage);
    if (success) {
      renderer.clearPassengerWaiting();
      fareDisplay.style.display = 'block';
      destHud.style.display = 'block';
      destName.textContent = passengers.currentPassenger.destination.name;
    }
    return;
  }

  // Try to drop off current passenger
  if (passengers.currentPassenger) {
    const result = passengers.dropoffPassenger(state, showMessage);
    if (result) {
      fareDisplay.style.display = 'none';
      destHud.style.display = 'none';
    }
    return;
  }
}

function startGame() {
  state.phase = 'playing';
  titleScreen.style.opacity = '0';
  setTimeout(() => { titleScreen.style.display = 'none'; }, 1000);
  speedDisplay.style.display = 'block';
  controlsHint.style.display = 'block';
  showMessage('夜の東京へようこそ。お客さんを見つけましょう。', 4000);
}

// Make startGame global
window.startGame = startGame;

// Traffic light cycle
function updateTrafficLight() {
  state.trafficLight.timer++;
  const t = state.trafficLight.timer;
  if (state.trafficLight.state === 'green' && t > 600) {
    state.trafficLight.state = 'yellow';
    state.trafficLight.timer = 0;
  } else if (state.trafficLight.state === 'yellow' && t > 90) {
    state.trafficLight.state = 'red';
    state.trafficLight.timer = 0;
  } else if (state.trafficLight.state === 'red' && t > 400) {
    state.trafficLight.state = 'green';
    state.trafficLight.timer = 0;
    state.trafficLight.z = 300 + Math.random() * 400;
  }
}

// Main game loop
function gameLoop() {
  if (state.phase === 'playing') {
    // Input handling
    const acceleration = 0.25;
    const braking = 0.5;
    const friction = 0.08;
    const steerSpeed = 2.5;
    const steerReturn = 1.5;

    if (keys['ArrowUp'] || keys['KeyW']) {
      state.speed = Math.min(state.maxSpeed, state.speed + acceleration);
    }
    if (keys['ArrowDown'] || keys['KeyS']) {
      state.speed = Math.max(0, state.speed - braking);
    }

    // Friction
    if (!keys['ArrowUp'] && !keys['KeyW']) {
      state.speed = Math.max(0, state.speed - friction);
    }

    // Steering
    if (keys['ArrowLeft'] || keys['KeyA']) {
      state.steering = Math.max(-50, state.steering - steerSpeed);
    } else if (keys['ArrowRight'] || keys['KeyD']) {
      state.steering = Math.min(50, state.steering + steerSpeed);
    } else {
      // Return to center
      if (Math.abs(state.steering) < steerReturn) {
        state.steering = 0;
      } else {
        state.steering -= Math.sign(state.steering) * steerReturn;
      }
    }

    // Update distance
    state.distance += state.speed * 0.05;

    // Update vanishing point based on steering
    renderer.vpX = 0.5 - state.steering * 0.002;

    // Update traffic light
    updateTrafficLight();

    // Update passengers
    passengers.update(state, showMessage);

    // If there's a waiting passenger, tell renderer
    if (passengers.waitingPassenger && !renderer.passengerWaiting) {
      renderer.setPassengerWaiting(passengers.waitingPassenger, state.distance);
    }

    // Update UI
    speedVal.textContent = Math.floor(state.speed);

    if (passengers.currentPassenger) {
      const fare = passengers.getCurrentFare(state);
      fareAmount.textContent = fare.toLocaleString();

      const remaining = passengers.getRemainingDistance(state);
      if (remaining !== null) {
        if (remaining <= 0) {
          destDist.textContent = '到着！SPACEで降車';
          destDist.style.color = '#FFD700';
        } else {
          destDist.textContent = `残り約 ${(remaining * 0.1).toFixed(1)} km`;
          destDist.style.color = '#aaa';
        }
      }
    }
  }

  // Draw
  renderer.draw(state);

  requestAnimationFrame(gameLoop);
}

// Start render loop (title screen shows while waiting)
gameLoop();
