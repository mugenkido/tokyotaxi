// ============================================
// renderer.js - 一人称視点描画エンジン
// ============================================

class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());

    // Rain particles
    this.raindrops = [];
    for (let i = 0; i < 150; i++) {
      this.raindrops.push(this._newRaindrop());
    }

    // Buildings along the road (persistent)
    this.leftBuildings = [];
    this.rightBuildings = [];
    this._generateBuildings();

    // Neon signs
    this.neonSigns = [];
    this._generateNeonSigns();

    // Street lights
    this.streetLights = [];
    for (let i = 0; i < 8; i++) {
      this.streetLights.push({ z: i * 150 + 50 });
    }

    // Other cars (oncoming / parked)
    this.otherCars = [];
    for (let i = 0; i < 3; i++) {
      this.otherCars.push({
        z: 200 + i * 300,
        lane: Math.random() > 0.5 ? -1 : 1,
        type: Math.floor(Math.random() * 3),
        tailColor: Math.random() > 0.5 ? '#ff0000' : '#ff3333',
      });
    }

    // Vanishing point
    this.vpX = 0.5;
    this.vpY = 0.38;

    // Flicker timer
    this.flickerTimer = 0;

    // Stars
    this.stars = [];
    for (let i = 0; i < 50; i++) {
      this.stars.push({
        x: Math.random(), y: Math.random() * 0.35,
        size: Math.random() * 1.5 + 0.5,
        blink: Math.random() * Math.PI * 2
      });
    }

    // Passenger waiting indicator
    this.passengerWaiting = null;
    this.passengerWaitZ = 0;
  }

  resize() {
    this.W = this.canvas.width = window.innerWidth;
    this.H = this.canvas.height = window.innerHeight;
  }

  _newRaindrop() {
    return {
      x: Math.random() * this.W,
      y: Math.random() * this.H,
      speed: Math.random() * 8 + 6,
      length: Math.random() * 20 + 10,
      opacity: Math.random() * 0.3 + 0.1,
    };
  }

  _generateBuildings() {
    const types = ['tall', 'medium', 'short', 'wide'];
    for (let i = 0; i < 20; i++) {
      const type = types[Math.floor(Math.random() * types.length)];
      let h, w;
      if (type === 'tall') { h = Math.random() * 200 + 250; w = Math.random() * 40 + 50; }
      else if (type === 'medium') { h = Math.random() * 150 + 120; w = Math.random() * 60 + 50; }
      else if (type === 'short') { h = Math.random() * 80 + 60; w = Math.random() * 70 + 60; }
      else { h = Math.random() * 100 + 80; w = Math.random() * 100 + 80; }

      const bld = {
        z: i * 100 + 20,
        height: h, width: w, type,
        color: `hsl(${220 + Math.random()*30}, ${20+Math.random()*15}%, ${8+Math.random()*8}%)`,
        windows: [],
        hasNeon: Math.random() > 0.6,
        neonColor: ['#FF1493','#00FFFF','#FF6B35','#ADFF2F','#FF00FF','#FFD700'][Math.floor(Math.random()*6)],
      };
      // Generate windows
      const cols = Math.floor(w / 16);
      const rows = Math.floor(h / 20);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (Math.random() > 0.4) {
            bld.windows.push({
              row: r, col: c,
              lit: Math.random() > 0.35,
              color: ['#FFD700','#FFA500','#87CEEB','#fff','#FFE4B5'][Math.floor(Math.random()*5)],
              flicker: Math.random() > 0.85,
            });
          }
        }
      }
      this.leftBuildings.push({ ...bld, side: -1 });
      this.rightBuildings.push({
        ...bld, side: 1,
        z: bld.z + 50,
        height: Math.random() * 200 + 100,
        color: `hsl(${220 + Math.random()*30}, ${20+Math.random()*15}%, ${8+Math.random()*8}%)`,
      });
    }
  }

  _generateNeonSigns() {
    const texts = [
      'カラオケ', 'BAR', '居酒屋', 'ラーメン', 'HOTEL', 'パチンコ',
      '焼肉', 'クラブ', '薬局', 'コンビニ', '寿司', 'TAXI',
      'カフェ', 'ゲーセン', '温泉', '牛丼'
    ];
    const colors = ['#FF1493', '#00FFFF', '#FF6B35', '#ADFF2F', '#FF00FF', '#FFD700', '#FF4444'];
    for (let i = 0; i < 12; i++) {
      this.neonSigns.push({
        z: i * 160 + 80,
        side: Math.random() > 0.5 ? -1 : 1,
        text: texts[Math.floor(Math.random() * texts.length)],
        color: colors[Math.floor(Math.random() * colors.length)],
        size: Math.random() * 0.5 + 0.8,
        yOffset: Math.random() * 60 + 30,
        flicker: Math.random() > 0.7,
        flickerPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  // Project 3D point to screen
  project(x, y, z) {
    if (z <= 0) z = 0.1;
    const scale = 600 / z;
    const vpXpx = this.W * this.vpX;
    const vpYpx = this.H * this.vpY;
    return {
      x: vpXpx + x * scale,
      y: vpYpx - y * scale + scale * 0.5,
      scale: scale
    };
  }

  draw(state) {
    const { ctx, W, H } = this;
    this.flickerTimer += 0.05;

    // === SKY ===
    const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.45);
    skyGrad.addColorStop(0, '#05050f');
    skyGrad.addColorStop(0.5, '#0a0a1a');
    skyGrad.addColorStop(1, '#151525');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H * 0.45);

    // Stars
    this.stars.forEach(s => {
      const brightness = 0.3 + 0.7 * Math.abs(Math.sin(this.flickerTimer * 0.3 + s.blink));
      ctx.fillStyle = `rgba(255,255,255,${brightness * 0.6})`;
      ctx.beginPath();
      ctx.arc(s.x * W, s.y * H, s.size, 0, Math.PI * 2);
      ctx.fill();
    });

    // City glow on horizon
    const glowGrad = ctx.createRadialGradient(W*0.5, H*0.38, 0, W*0.5, H*0.38, W*0.6);
    glowGrad.addColorStop(0, 'rgba(255,100,50,0.08)');
    glowGrad.addColorStop(0.5, 'rgba(100,50,150,0.04)');
    glowGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, W, H * 0.5);

    // === BUILDINGS (far to near) ===
    const allBuildings = [...this.leftBuildings, ...this.rightBuildings].sort((a, b) => b.z - a.z);
    allBuildings.forEach(b => {
      const zAdjusted = ((b.z - state.distance * 0.3) % 2000 + 2000) % 2000;
      if (zAdjusted < 5 || zAdjusted > 1500) return;

      const roadHalfWidth = 180;
      const xBase = b.side * (roadHalfWidth + b.width * 0.5 + 20);
      const p = this.project(xBase, 0, zAdjusted);
      const pTop = this.project(xBase, b.height, zAdjusted);

      const screenW = b.width * p.scale * 0.8;
      const screenH = p.y - pTop.y;
      if (screenW < 2 || screenH < 2) return;

      // Building body
      ctx.fillStyle = b.color;
      ctx.fillRect(p.x - screenW/2, pTop.y, screenW, screenH);

      // Building edge highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      ctx.strokeRect(p.x - screenW/2, pTop.y, screenW, screenH);

      // Windows
      if (screenW > 15) {
        const cols = Math.floor(b.width / 16);
        const rows = Math.floor(b.height / 20);
        const winW = screenW / (cols + 1);
        const winH = screenH / (rows + 1);
        b.windows.forEach(w => {
          if (!w.lit) return;
          if (w.flicker && Math.sin(this.flickerTimer * 3 + w.row) > 0.3) return;
          const wx = p.x - screenW/2 + (w.col + 0.5) * winW;
          const wy = pTop.y + (w.row + 0.5) * winH;
          if (winW > 3) {
            ctx.fillStyle = w.color;
            ctx.globalAlpha = 0.7;
            ctx.fillRect(wx, wy, winW * 0.6, winH * 0.5);
            // Window glow
            ctx.globalAlpha = 0.15;
            ctx.fillRect(wx - 1, wy - 1, winW * 0.6 + 2, winH * 0.5 + 2);
            ctx.globalAlpha = 1;
          }
        });
      }
    });

    // === ROAD ===
    this._drawRoad(state);

    // === NEON SIGNS ===
    this.neonSigns.forEach(n => {
      const zAdjusted = ((n.z - state.distance * 0.3) % 1920 + 1920) % 1920;
      if (zAdjusted < 10 || zAdjusted > 800) return;

      const xPos = n.side * 220;
      const p = this.project(xPos, n.yOffset + 40, zAdjusted);
      const fontSize = Math.max(8, Math.min(36, 20 * p.scale * n.size * 0.02));

      let alpha = 1;
      if (n.flicker) {
        alpha = Math.sin(this.flickerTimer * 4 + n.flickerPhase) > -0.2 ? 1 : 0.1;
      }

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `bold ${fontSize}px sans-serif`;
      ctx.fillStyle = n.color;
      ctx.shadowColor = n.color;
      ctx.shadowBlur = 20;
      ctx.textAlign = 'center';
      ctx.fillText(n.text, p.x, p.y);
      ctx.shadowBlur = 40;
      ctx.globalAlpha = alpha * 0.3;
      ctx.fillText(n.text, p.x, p.y);
      ctx.restore();
    });

    // === STREET LIGHTS ===
    this.streetLights.forEach(sl => {
      const zAdjusted = ((sl.z - state.distance * 0.3) % 1200 + 1200) % 1200;
      if (zAdjusted < 5 || zAdjusted > 600) return;

      [-1, 1].forEach(side => {
        const xPos = side * 160;
        const pBase = this.project(xPos, 0, zAdjusted);
        const pTop = this.project(xPos, 100, zAdjusted);
        const pLight = this.project(xPos - side * 30, 95, zAdjusted);

        // Pole
        ctx.strokeStyle = '#333';
        ctx.lineWidth = Math.max(1, 3 * pBase.scale * 0.01);
        ctx.beginPath();
        ctx.moveTo(pBase.x, pBase.y);
        ctx.lineTo(pTop.x, pTop.y);
        ctx.lineTo(pLight.x, pLight.y);
        ctx.stroke();

        // Light cone
        const lightGrad = ctx.createRadialGradient(pLight.x, pLight.y, 0, pLight.x, pLight.y, 60 * pBase.scale * 0.01);
        lightGrad.addColorStop(0, 'rgba(255,200,100,0.4)');
        lightGrad.addColorStop(0.5, 'rgba(255,200,100,0.1)');
        lightGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = lightGrad;
        ctx.beginPath();
        ctx.arc(pLight.x, pLight.y, 60 * pBase.scale * 0.01, 0, Math.PI * 2);
        ctx.fill();
      });
    });

    // === PASSENGER WAITING ===
    if (this.passengerWaiting) {
      this._drawWaitingPassenger(state);
    }

    // === OTHER CARS ===
    this._drawOtherCars(state);

    // === RAIN ===
    if (state.raining) {
      this._drawRain(state);
    }

    // === DASHBOARD ===
    this._drawDashboard(state);

    // === SIGNAL / TRAFFIC LIGHT ===
    this._drawTrafficLights(state);
  }

  _drawRoad(state) {
    const { ctx, W, H } = this;
    const vpX = W * this.vpX;
    const vpY = H * this.vpY;

    // Ground
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.moveTo(0, vpY);
    ctx.lineTo(W, vpY);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();

    // Road surface
    const roadL = this.project(-150, 0, 10);
    const roadR = this.project(150, 0, 10);
    const roadFarL = this.project(-150, 0, 1500);
    const roadFarR = this.project(150, 0, 1500);

    const roadGrad = ctx.createLinearGradient(0, vpY, 0, H);
    roadGrad.addColorStop(0, '#222');
    roadGrad.addColorStop(0.5, '#2a2a2a');
    roadGrad.addColorStop(1, '#333');
    ctx.fillStyle = roadGrad;
    ctx.beginPath();
    ctx.moveTo(roadFarL.x, roadFarL.y);
    ctx.lineTo(roadFarR.x, roadFarR.y);
    ctx.lineTo(roadR.x, roadR.y);
    ctx.lineTo(roadL.x, roadL.y);
    ctx.fill();

    // Center line (dashed)
    const dashCount = 20;
    for (let i = 0; i < dashCount; i++) {
      const zStart = ((i * 60 - state.distance * 0.3) % 1200 + 1200) % 1200 + 5;
      const zEnd = zStart + 25;
      if (zStart > 800) continue;
      const p1 = this.project(0, 0, zStart);
      const p2 = this.project(0, 0, zEnd);

      ctx.strokeStyle = `rgba(255,200,0,${Math.max(0, 1 - zStart/600)})`;
      ctx.lineWidth = Math.max(1, 4 * p1.scale * 0.005);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    // Edge lines
    [-140, 140].forEach(xPos => {
      for (let i = 0; i < dashCount; i++) {
        const zStart = ((i * 80 - state.distance * 0.3) % 1600 + 1600) % 1600 + 5;
        const zEnd = zStart + 40;
        if (zStart > 800) continue;
        const p1 = this.project(xPos, 0, zStart);
        const p2 = this.project(xPos, 0, zEnd);

        ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.7 - zStart/600)})`;
        ctx.lineWidth = Math.max(1, 3 * p1.scale * 0.005);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
    });

    // Wet road reflections
    if (state.raining) {
      for (let i = 0; i < 15; i++) {
        const z = 20 + i * 40;
        const p = this.project((Math.random()-0.5) * 200, 0, z);
        const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 20 + Math.random() * 30);
        const neonCol = ['#FF1493','#00FFFF','#FFD700'][Math.floor(Math.random()*3)];
        grd.addColorStop(0, neonCol.replace(')', ',0.06)').replace('rgb', 'rgba'));
        grd.addColorStop(1, 'transparent');
        ctx.fillStyle = grd;
        ctx.fillRect(p.x - 40, p.y - 5, 80, 10);
      }
    }
  }

  _drawRain(state) {
    const { ctx, W, H } = this;
    this.raindrops.forEach(r => {
      r.y += r.speed * (1 + state.speed * 0.02);
      r.x -= state.steering * 0.5;
      if (r.y > H) { Object.assign(r, this._newRaindrop()); r.y = -20; }
      if (r.x < 0) r.x = W;
      if (r.x > W) r.x = 0;

      ctx.strokeStyle = `rgba(180,200,255,${r.opacity})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - state.steering * 0.3, r.y + r.length);
      ctx.stroke();
    });

    // Windshield water effect
    ctx.fillStyle = 'rgba(100,150,200,0.02)';
    ctx.fillRect(0, 0, W, H);
  }

  _drawOtherCars(state) {
    const { ctx } = this;
    this.otherCars.forEach(car => {
      const zAdjusted = ((car.z - state.distance * 0.15) % 900 + 900) % 900;
      if (zAdjusted < 20 || zAdjusted > 600) return;

      const xPos = car.lane * 70;
      const p = this.project(xPos, 0, zAdjusted);
      const pTop = this.project(xPos, 30, zAdjusted);
      const carW = 50 * p.scale * 0.015;
      const carH = p.y - pTop.y;
      if (carW < 3) return;

      // Car body
      ctx.fillStyle = '#111';
      ctx.fillRect(p.x - carW/2, pTop.y, carW, carH);

      // Tail lights (red glow)
      if (car.lane === 1) { // same direction, show tail lights
        ctx.fillStyle = car.tailColor;
        ctx.shadowColor = car.tailColor;
        ctx.shadowBlur = 10;
        ctx.fillRect(p.x - carW/2, pTop.y + carH * 0.7, carW * 0.2, carH * 0.15);
        ctx.fillRect(p.x + carW/2 - carW*0.2, pTop.y + carH * 0.7, carW * 0.2, carH * 0.15);
        ctx.shadowBlur = 0;
      } else { // oncoming, show headlights
        ctx.fillStyle = '#fff';
        ctx.shadowColor = '#FFE4B5';
        ctx.shadowBlur = 15;
        ctx.fillRect(p.x - carW/2, pTop.y + carH * 0.6, carW * 0.2, carH * 0.15);
        ctx.fillRect(p.x + carW/2 - carW*0.2, pTop.y + carH * 0.6, carW * 0.2, carH * 0.15);
        ctx.shadowBlur = 0;
      }
    });
  }

  _drawWaitingPassenger(state) {
    const { ctx } = this;
    const pInfo = this.passengerWaiting;
    const z = ((this.passengerWaitZ - state.distance * 0.3) % 1200 + 1200) % 1200;
    if (z < 5 || z > 400) {
      // Reset for next appearance
      this.passengerWaitZ = state.distance * 0.3 + 200 + Math.random() * 100;
      return;
    }

    const side = 1; // right side of road
    const xPos = 165;
    const pBase = this.project(xPos, 0, z);
    const pHead = this.project(xPos, 40, z);
    const personH = pBase.y - pHead.y;
    if (personH < 5) return;

    // Person silhouette
    ctx.fillStyle = '#222';
    ctx.fillRect(pBase.x - personH*0.15, pHead.y + personH*0.3, personH*0.3, personH*0.7);
    // Head
    ctx.beginPath();
    ctx.arc(pBase.x, pHead.y + personH*0.15, personH*0.15, 0, Math.PI*2);
    ctx.fill();

    // Waving hand indicator
    const wave = Math.sin(this.flickerTimer * 5) * 0.3;
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pBase.x + personH*0.15, pHead.y + personH*0.35);
    ctx.lineTo(pBase.x + personH*0.35, pHead.y + personH*0.15 + wave * personH*0.2);
    ctx.stroke();

    // "乗車" indicator
    if (z < 100) {
      ctx.save();
      ctx.fillStyle = '#FFD700';
      ctx.shadowColor = '#FFD700';
      ctx.shadowBlur = 10;
      ctx.font = `bold ${Math.min(18, personH*0.4)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('🖐 SPACE', pBase.x, pHead.y - 10);
      ctx.restore();
    }
  }

  _drawTrafficLights(state) {
    const { ctx } = this;
    if (!state.trafficLight) return;

    const z = ((state.trafficLight.z - state.distance * 0.3) % 1200 + 1200) % 1200;
    if (z < 5 || z > 500) return;

    const p = this.project(120, 80, z);
    const size = Math.max(4, 20 * p.scale * 0.01);

    // Signal box
    ctx.fillStyle = '#222';
    ctx.fillRect(p.x - size * 0.8, p.y - size * 2, size * 1.6, size * 4);

    // Lights
    const colors = ['#ff0000', '#ffaa00', '#00ff00'];
    const activeIdx = state.trafficLight.state === 'red' ? 0 :
                      state.trafficLight.state === 'yellow' ? 1 : 2;
    colors.forEach((c, i) => {
      const ly = p.y - size * 1.5 + i * size * 1.3;
      ctx.beginPath();
      ctx.arc(p.x, ly, size * 0.4, 0, Math.PI * 2);
      if (i === activeIdx) {
        ctx.fillStyle = c;
        ctx.shadowColor = c;
        ctx.shadowBlur = 15;
      } else {
        ctx.fillStyle = '#333';
        ctx.shadowBlur = 0;
      }
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }

  _drawDashboard(state) {
    const { ctx, W, H } = this;

    // Dashboard base
    const dashY = H * 0.82;
    const dashGrad = ctx.createLinearGradient(0, dashY, 0, H);
    dashGrad.addColorStop(0, 'rgba(20,20,20,0.0)');
    dashGrad.addColorStop(0.2, 'rgba(20,20,20,0.7)');
    dashGrad.addColorStop(1, 'rgba(10,10,10,0.95)');
    ctx.fillStyle = dashGrad;
    ctx.fillRect(0, dashY, W, H - dashY);

    // Steering wheel hint
    const steerX = W * 0.5 + state.steering * 2;
    const steerY = H * 0.92;
    const steerR = 45;

    ctx.strokeStyle = 'rgba(60,60,60,0.6)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(steerX, steerY, steerR, Math.PI * 0.7, Math.PI * 2.3);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(80,80,80,0.4)';
    ctx.lineWidth = 3;
    // Horizontal bar
    ctx.beginPath();
    ctx.moveTo(steerX - steerR * 0.8, steerY);
    ctx.lineTo(steerX + steerR * 0.8, steerY);
    ctx.stroke();

    // Headlight beams
    const beamGrad = ctx.createRadialGradient(W*0.5, H*0.65, 20, W*0.5, H*0.45, W*0.4);
    beamGrad.addColorStop(0, 'rgba(255,230,180,0.03)');
    beamGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(W*0.35, H*0.82);
    ctx.lineTo(W*0.3, H*0.45);
    ctx.lineTo(W*0.7, H*0.45);
    ctx.lineTo(W*0.65, H*0.82);
    ctx.fill();
  }

  setPassengerWaiting(info, distance) {
    this.passengerWaiting = info;
    this.passengerWaitZ = distance * 0.3 + 250;
  }

  clearPassengerWaiting() {
    this.passengerWaiting = null;
  }
}
