// Gobble Run — everything the player sees, painted on one canvas. The
// renderer reads the world and paints the sky, the scrolling farm, the
// turkey, the farmer, the obstacles, the HUD and the title, pause and end
// screens. It draws nothing from files: every sprite is canvas vector art,
// so the game needs no image assets at all.
'use strict';

function createGobbleRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const buttons = { start: null, again: null, pause: null, mute: null };

  function roundRect(x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + width, y, x + width, y + height, radius);
    ctx.arcTo(x + width, y + height, x, y + height, radius);
    ctx.arcTo(x, y + height, x, y, radius);
    ctx.arcTo(x, y, x + width, y, radius);
    ctx.closePath();
  }

  function drawGobbleSky(zone, time) {
    const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    gradient.addColorStop(0, zone.skyTop);
    gradient.addColorStop(0.62, zone.skyBottom);
    gradient.addColorStop(0.62, zone.ground);
    gradient.addColorStop(1, zone.ground);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    // Sun with a warm halo.
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(1080, 110, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
    ctx.beginPath();
    ctx.arc(1080, 110, 78, 0, Math.PI * 2);
    ctx.fill();
    // Slow clouds.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 + time * 12) % (VIEW_WIDTH + 240)) - 120;
      const cy = 70 + i * 46;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 44, cy + 6, 44, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 46, cy + 8, 38, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGobbleKitchenWall(time) {
    ctx.fillStyle = '#f3d9a4';
    ctx.fillRect(0, 0, VIEW_WIDTH, GROUND_Y);
    ctx.fillStyle = '#e8c88f';
    for (let y = 40; y < GROUND_Y - 60; y += 86) {
      ctx.fillRect(0, y, VIEW_WIDTH, 4);
    }
    // A window onto the autumn sky.
    ctx.fillStyle = '#7ec8f7';
    roundRect(880, 90, 300, 220, 12);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(980, 150, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8b5a2b';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(1030, 90);
    ctx.lineTo(1030, 310);
    ctx.moveTo(880, 200);
    ctx.lineTo(1180, 200);
    ctx.stroke();
    // Hanging pots and a pan, swaying gently.
    for (let i = 0; i < 3; i += 1) {
      const px = 150 + i * 130;
      const sway = Math.sin(time * 1.2 + i) * 4;
      ctx.strokeStyle = '#5b4636';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px + sway, 40);
      ctx.lineTo(px + sway, 110);
      ctx.stroke();
      ctx.fillStyle = i === 2 ? '#3f3f3f' : '#6b6b6b';
      ctx.beginPath();
      ctx.arc(px + sway, 140, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2b2b2b';
      ctx.beginPath();
      ctx.arc(px + sway, 140, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    // Checkered kitchen tiles for the floor.
    for (let x = 0; x < VIEW_WIDTH; x += 80) {
      for (let y = GROUND_Y; y < VIEW_HEIGHT; y += 70) {
        ctx.fillStyle = ((x / 80 + y / 70) % 2 === 0) ? '#c98f4e' : '#a8763e';
        ctx.fillRect(x, y, 80, 70);
      }
    }
  }

  function drawGobbleHills(scroll, zone, time) {
    if (zone.name === 'KITCHEN') {
      drawGobbleKitchenWall(time);
      return;
    }
    // Far hills.
    ctx.fillStyle = zone.name === 'PUMPKIN FIELD' ? '#c98a4b' : '#6a9a52';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = 0; x <= VIEW_WIDTH; x += 40) {
      const hill = Math.sin((x + scroll * 0.2) * 0.006) * 46 + Math.sin((x + scroll * 0.2) * 0.013) * 22;
      ctx.lineTo(x, GROUND_Y - 120 - hill);
    }
    ctx.lineTo(VIEW_WIDTH, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    // Near trees and the barn, scrolling a little faster.
    const offset = scroll * 0.45;
    for (let i = -1; i < 7; i += 1) {
      const tx = ((i * 260 - offset) % (VIEW_WIDTH + 260) + VIEW_WIDTH + 260) % (VIEW_WIDTH + 260) - 130;
      drawGobbleTree(tx, GROUND_Y - 30, i % 2 === 0);
    }
    drawGobbleBarn(((420 - scroll * 0.45) % (VIEW_WIDTH + 500) + VIEW_WIDTH + 500) % (VIEW_WIDTH + 500) - 250);
  }

  function drawGobbleTree(x, groundY, pine) {
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(x - 6, groundY - 60, 12, 60);
    if (pine) {
      ctx.fillStyle = '#2f6b2f';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x - 44 + i * 10, groundY - 50 - i * 34);
        ctx.lineTo(x, groundY - 110 - i * 34);
        ctx.lineTo(x + 44 - i * 10, groundY - 50 - i * 34);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#d97b29';
      ctx.beginPath();
      ctx.arc(x, groundY - 96, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8a13c';
      ctx.beginPath();
      ctx.arc(x - 26, groundY - 74, 28, 0, Math.PI * 2);
      ctx.arc(x + 28, groundY - 78, 30, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGobbleBarn(x) {
    ctx.fillStyle = '#a63a1f';
    ctx.fillRect(x, GROUND_Y - 190, 220, 190);
    ctx.beginPath();
    ctx.moveTo(x - 16, GROUND_Y - 190);
    ctx.lineTo(x + 110, GROUND_Y - 260);
    ctx.lineTo(x + 236, GROUND_Y - 190);
    ctx.closePath();
    ctx.fillStyle = '#7e2a15';
    ctx.fill();
    ctx.strokeStyle = '#7e2a15';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + 110, GROUND_Y - 190);
    ctx.lineTo(x + 110, GROUND_Y);
    ctx.moveTo(x, GROUND_Y - 120);
    ctx.lineTo(x + 220, GROUND_Y - 120);
    ctx.stroke();
    ctx.fillStyle = '#f7d774';
    ctx.beginPath();
    ctx.arc(x + 110, GROUND_Y - 210, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawGobbleGround(scroll, zone) {
    if (zone.name === 'KITCHEN') return;
    ctx.fillStyle = zone.ground;
    ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 8);
    // Grass tufts and stones scrolling with the world.
    const offset = scroll;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 24; i += 1) {
      const gx = ((i * 173 - offset) % (VIEW_WIDTH + 80) + VIEW_WIDTH + 80) % (VIEW_WIDTH + 80) - 40;
      const gy = GROUND_Y + 24 + ((i * 53) % 96);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 5, gy - 14);
      ctx.moveTo(gx + 4, gy);
      ctx.lineTo(gx + 8, gy - 12);
      ctx.stroke();
    }
    if (zone.name === 'PUMPKIN FIELD') {
      ctx.fillStyle = '#e07830';
      for (let i = 0; i < 6; i += 1) {
        const px = ((i * 311 - offset * 0.8) % (VIEW_WIDTH + 120) + VIEW_WIDTH + 120) % (VIEW_WIDTH + 120) - 60;
        ctx.beginPath();
        ctx.ellipse(px, GROUND_Y + 118, 26, 20, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawGobbleTurkey(state, x, y, scale, pose) {
    const turkey = state.turkey;
    const panicked = state.farmerGap < FARMER_CLOSE_GAP && state.screen === SCREEN_PLAYING;
    const phase = turkey.runPhase;
    const legSwing = Math.sin(phase * 2) * 14;
    const bob = turkey.onGround && state.screen === SCREEN_PLAYING ? Math.abs(Math.sin(phase * 2)) * 3 : 0;
    ctx.save();
    ctx.translate(x, y - bob);
    ctx.scale(scale, scale);
    if (pose === 'slide') ctx.scale(1.25, 0.72);
    // Tail fan: five feathers behind the body.
    const featherColors = ['#d97b29', '#b8452a', '#e8a13c', '#c65d21', '#a63a1f'];
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + (i - 2) * 0.42;
      ctx.save();
      ctx.translate(-30, -18);
      ctx.rotate(angle);
      ctx.fillStyle = featherColors[i];
      ctx.beginPath();
      ctx.ellipse(0, -30, 13, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.ellipse(0, -44, 5, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Legs, running or tucked in the air.
    ctx.strokeStyle = '#e8912d';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    if (turkey.onGround && pose !== 'slide') {
      ctx.beginPath();
      ctx.moveTo(-8, 26);
      ctx.lineTo(-8 + legSwing, 44);
      ctx.moveTo(10, 26);
      ctx.lineTo(10 - legSwing, 44);
      ctx.stroke();
    } else if (pose === 'slide') {
      ctx.beginPath();
      ctx.moveTo(-6, 30);
      ctx.lineTo(22, 40);
      ctx.moveTo(10, 30);
      ctx.lineTo(34, 40);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-8, 26);
      ctx.lineTo(2, 40);
      ctx.moveTo(10, 26);
      ctx.lineTo(18, 38);
      ctx.stroke();
    }
    // Body.
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 46, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a06b35';
    ctx.beginPath();
    ctx.ellipse(4, -8, 34, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing, flapping with the run.
    const wingFlap = turkey.onGround ? Math.sin(phase * 2) * 6 : -14;
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.ellipse(-6, -2 + wingFlap * 0.4, 26, 15, -0.3 + wingFlap * 0.01, 0, Math.PI * 2);
    ctx.fill();
    // Head, beak, wattle and a very worried eye.
    ctx.fillStyle = '#a06b35';
    ctx.beginPath();
    ctx.arc(36, -30, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(50, -32);
    ctx.lineTo(66, -26);
    ctx.lineTo(50, -22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d43d2a';
    ctx.beginPath();
    ctx.ellipse(44, -16, 5, 9, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(40, -36, panicked ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(42, -36, panicked ? 3.5 : 2.5, 0, Math.PI * 2);
    ctx.fill();
    if (panicked) {
      ctx.fillStyle = '#7ec8f7';
      ctx.beginPath();
      ctx.ellipse(56, -48, 4, 7, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawGobbleFarmer(state, x, y, scale) {
    const phase = state.time * 9;
    const legSwing = Math.sin(phase) * 16;
    const throwing = state.farmerThrowing > 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    // Legs: dark work trousers, pumping.
    ctx.strokeStyle = '#2b3a67';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -52);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(8, -52);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();
    // Overalls over a red shirt.
    ctx.fillStyle = '#c0392b';
    roundRect(-24, -108, 48, 60, 10);
    ctx.fill();
    ctx.fillStyle = '#2b3a67';
    ctx.fillRect(-24, -84, 48, 36);
    ctx.fillRect(-20, -108, 8, 30);
    ctx.fillRect(12, -108, 8, 30);
    // Arms: one pumps, the other holds a knife when close, winds up to throw.
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-20, -96);
    ctx.lineTo(-34, -70 + Math.sin(phase) * 8);
    ctx.stroke();
    if (throwing) {
      ctx.beginPath();
      ctx.moveTo(20, -96);
      ctx.lineTo(52, -128);
      ctx.stroke();
      drawGobbleKnife(58, -134, -0.7, 0.8);
    } else if (state.farmerGap < FARMER_CLOSE_GAP) {
      ctx.beginPath();
      ctx.moveTo(20, -96);
      ctx.lineTo(44, -76);
      ctx.stroke();
      drawGobbleKnife(50, -72, 0.5, 0.8);
    } else {
      ctx.beginPath();
      ctx.moveTo(20, -96);
      ctx.lineTo(36, -70 - Math.sin(phase) * 8);
      ctx.stroke();
    }
    // Head: angry farmer with a straw hat and a moustache.
    ctx.fillStyle = '#f0c08a';
    ctx.beginPath();
    ctx.arc(0, -128, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5b4636';
    ctx.beginPath();
    ctx.ellipse(0, -118, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-12, -134);
    ctx.lineTo(-2, -130);
    ctx.moveTo(12, -134);
    ctx.lineTo(2, -130);
    ctx.stroke();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(-7, -130, 2.5, 0, Math.PI * 2);
    ctx.arc(7, -130, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Straw hat.
    ctx.fillStyle = '#e8c33c';
    ctx.beginPath();
    ctx.ellipse(0, -142, 32, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -148, 18, 12, 0, Math.PI, 0);
    ctx.fill();
    ctx.restore();
  }

  function drawGobbleKnife(x, y, angle, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale || 1, scale || 1);
    ctx.fillStyle = '#dfe6ea';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(34, -4);
    ctx.lineTo(44, 0);
    ctx.lineTo(34, 4);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.lineTo(32, -1);
    ctx.stroke();
    ctx.fillStyle = '#6b4423';
    roundRect(-20, -6, 20, 12, 4);
    ctx.fill();
    ctx.restore();
  }

  function drawGobbleObstacle(obstacle, time) {
    const x = obstacle.x;
    const y = obstacle.y;
    if (obstacle.kind === KIND_FENCE) {
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(x, y, 10, obstacle.height);
      ctx.fillRect(x + obstacle.width - 10, y, 10, obstacle.height);
      ctx.fillStyle = '#8b5e33';
      ctx.fillRect(x - 4, y + 12, obstacle.width + 8, 12);
      ctx.fillRect(x - 4, y + 40, obstacle.width + 8, 12);
      return;
    }
    if (obstacle.kind === KIND_HAY) {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.ellipse(x + obstacle.width / 2, y + obstacle.height, obstacle.width / 2, obstacle.height, 0, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = '#b07f2a';
      ctx.lineWidth = 3;
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + 12 + i * 18, y + obstacle.height - 8);
        ctx.lineTo(x + 18 + i * 18, y + 18);
        ctx.stroke();
      }
      return;
    }
    if (obstacle.kind === KIND_PUMPKIN) {
      ctx.fillStyle = '#e07830';
      ctx.beginPath();
      ctx.ellipse(x + obstacle.width / 2, y + obstacle.height / 2, 30, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b85a1e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x + obstacle.width / 2, y + obstacle.height / 2, 16, 26, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.fillStyle = '#2f6b2f';
      ctx.fillRect(x + obstacle.width / 2 - 3, y - 8, 7, 12);
      return;
    }
    if (obstacle.kind === KIND_OVEN) {
      ctx.fillStyle = '#3a3a3a';
      roundRect(x, y, obstacle.width, obstacle.height, 8);
      ctx.fill();
      ctx.fillStyle = '#222222';
      roundRect(x + 14, y + 34, obstacle.width - 28, 62, 6);
      ctx.fill();
      const flicker = 0.7 + Math.sin(time * 9 + x) * 0.3;
      ctx.fillStyle = 'rgba(255, ' + Math.floor(120 + flicker * 80) + ', 30, 0.95)';
      roundRect(x + 22, y + 42, obstacle.width - 44, 46, 4);
      ctx.fill();
      ctx.fillStyle = '#f7d774';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(x + 26 + i * 30, y + 16, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#555555';
      ctx.fillRect(x + obstacle.width / 2 - 12, y - 26, 24, 26);
      ctx.fillStyle = 'rgba(200, 200, 200, 0.5)';
      ctx.beginPath();
      ctx.arc(x + obstacle.width / 2, y - 40 - (time * 20 % 30), 10, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (obstacle.kind === KIND_KNIFE_GROUND) {
      drawGobbleKnife(x + 8, y + 14, -0.5, 1.1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.beginPath();
      ctx.ellipse(x + 40, GROUND_Y + 2, 26, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (obstacle.kind === KIND_KNIFE_FALL) {
      drawGobbleKnife(x + 30, y + 11, obstacle.rotation || 0, 1);
      return;
    }
    if (obstacle.kind === KIND_MUD) {
      ctx.fillStyle = '#6b4a26';
      ctx.beginPath();
      ctx.ellipse(x + obstacle.width / 2, y + 8, obstacle.width / 2, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.ellipse(x + obstacle.width / 2 - 20, y + 5, 22, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (obstacle.kind === KIND_ROLLING_PIN) {
      ctx.save();
      ctx.translate(x + obstacle.width / 2, y + obstacle.height / 2);
      ctx.rotate(obstacle.rollPhase || 0);
      ctx.fillStyle = '#d9b380';
      roundRect(-34, -11, 68, 22, 10);
      ctx.fill();
      ctx.fillStyle = '#8b5e33';
      ctx.fillRect(-46, -6, 12, 12);
      ctx.fillRect(34, -6, 12, 12);
      ctx.restore();
      return;
    }
    if (obstacle.kind === KIND_KNIFE_THROWN) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 26, y + 9);
      ctx.lineTo(x - 6, y + 9);
      ctx.moveTo(x - 40, y + 9);
      ctx.lineTo(x - 30, y + 9);
      ctx.stroke();
      drawGobbleKnife(x + 33, y + 9, 0, 1);
    }
  }

  function drawGobbleItem(item) {
    const bobY = Math.sin(item.bob || 0) * 5;
    if (item.kind === KIND_CORN) {
      ctx.save();
      ctx.translate(item.x + 15, item.y + 17 + bobY);
      ctx.fillStyle = '#3f7a2f';
      ctx.beginPath();
      ctx.ellipse(-12, 6, 7, 14, -0.6, 0, Math.PI * 2);
      ctx.ellipse(12, 6, 7, 14, 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd94a';
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8b93c';
      for (let r = -1; r <= 1; r += 1) {
        for (let c = -1; c <= 1; c += 1) {
          ctx.beginPath();
          ctx.arc(c * 6, r * 9, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.translate(item.x + 20, item.y + 22 + bobY);
    ctx.rotate(Math.sin(item.bob || 0) * 0.2);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 20, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8912d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 18);
    ctx.stroke();
    ctx.restore();
  }

  function drawGobbleParticles(state) {
    for (let i = 0; i < state.particles.length; i += 1) {
      const particle = state.particles[i];
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawGobbleHeart(x, y, filled, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = filled ? '#e63946' : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-12, -4, -8, -14, 0, -6);
    ctx.bezierCurveTo(8, -14, 12, -4, 0, 8);
    ctx.fill();
    ctx.restore();
  }

  function drawGobbleHud(state) {
    const zone = state.screen === SCREEN_TITLE ? ZONES[0] : currentZoneOf(state);
    ctx.fillStyle = 'rgba(20, 16, 10, 0.55)';
    roundRect(16, 14, VIEW_WIDTH - 32, 64, 14);
    ctx.fill();
    // Lives as hearts.
    for (let i = 0; i < START_LIVES; i += 1) {
      drawGobbleHeart(52 + i * 38, 46, i < state.lives, 1.4);
    }
    // Score.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('SCORE ' + state.score.toLocaleString('en-US'), 180, 47);
    // Distance and the road to the forest.
    const progress = Math.min(1, state.distance / GOAL_DISTANCE);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(Math.floor(state.distance) + ' m', 640, 34);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    roundRect(480, 52, 320, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#7ec850';
    roundRect(480, 52, 320 * progress, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('🌲', 812, 58);
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(zone.name, 1030, 36);
    ctx.fillStyle = '#ffd94a';
    ctx.fillText(state.speed > 520 ? 'VERY FAST!' : state.speed > 420 ? 'FAST' : 'STEADY', 1030, 60);
    // Pause and mute buttons, top right.
    buttons.pause = { x: 1072, y: 22, width: 48, height: 48 };
    buttons.mute = { x: 1130, y: 22, width: 48, height: 48 };
    drawGobbleIconButton(buttons.pause, state.screen === SCREEN_PAUSED ? '▶' : '❚❚');
    drawGobbleIconButton(buttons.mute, state.muted ? '✕' : '♪');
    // The farmer is close: flash the warning.
    if (state.screen === SCREEN_PLAYING && state.farmerGap < FARMER_CLOSE_GAP) {
      if (Math.floor(state.time * 4) % 2 === 0) {
        ctx.fillStyle = 'rgba(230, 57, 70, 0.9)';
        roundRect(440, 92, 400, 40, 10);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⚠ THE FARMER IS CLOSE! ⚠', 640, 113);
      }
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  function drawGobbleIconButton(rect, label) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    roundRect(rect.x, rect.y, rect.width, rect.height, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, rect.x + rect.width / 2, rect.y + rect.height / 2 + 1);
    ctx.textBaseline = 'alphabetic';
  }

  function currentZoneOf(state) {
    for (let i = 0; i < ZONES.length; i += 1) {
      if (state.distance < ZONES[i].to) return ZONES[i];
    }
    return ZONES[ZONES.length - 1];
  }

  function drawGobbleWorldScene(state) {
    const zone = currentZoneOf(state);
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 24 : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 18 : 0;
    ctx.save();
    ctx.translate(shakeX, shakeY);
    drawGobbleSky(zone, state.time);
    drawGobbleHills(state.scroll, zone, state.time);
    drawGobbleGround(state.scroll, zone);
    // The forest gate at the end of the run: it rides in from the right as
    // the remaining distance shrinks, and the turkey runs through it.
    const remainingPx = (GOAL_DISTANCE - state.distance) / METRES_PER_PIXEL;
    if (remainingPx < VIEW_WIDTH) {
      drawGobbleForestGate(TURKEY_X + remainingPx);
    }
    for (let i = 0; i < state.items.length; i += 1) drawGobbleItem(state.items[i]);
    for (let i = 0; i < state.obstacles.length; i += 1) drawGobbleObstacle(state.obstacles[i], state.time);
    // The farmer runs behind the turkey, or grabs it on the caught screen.
    const farmerX = TURKEY_X - state.farmerGap;
    if (state.screen !== SCREEN_ESCAPED) {
      drawGobbleFarmer(state, Math.max(30, farmerX), GROUND_Y, 1);
    }
    const turkey = state.turkey;
    const pose = turkey.sliding > 0 ? 'slide' : turkey.onGround ? 'run' : 'jump';
    const flashing = turkey.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
    if (!flashing) {
      drawGobbleTurkey(state, TURKEY_X + 44, turkey.y + TURKEY_HEIGHT, 1, pose);
    }
    drawGobbleParticles(state);
    ctx.restore();
    if (state.flash > 0) {
      ctx.fillStyle = 'rgba(230, 57, 70, ' + (state.flash * 1.4).toFixed(2) + ')';
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    }
  }

  function drawGobbleForestGate(x) {
    ctx.fillStyle = '#2f6b2f';
    ctx.fillRect(x - 14, GROUND_Y - 260, 28, 260);
    ctx.fillRect(x + 120, GROUND_Y - 260, 28, 260);
    ctx.fillStyle = '#3f8a3f';
    ctx.beginPath();
    ctx.arc(x, GROUND_Y - 260, 90, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FOREST →', x + 67, GROUND_Y - 290);
    ctx.textAlign = 'left';
  }

  function drawGobbleTitleScreen(state) {
    drawGobbleSky(ZONES[0], state.time);
    drawGobbleHills(0, ZONES[0], state.time);
    drawGobbleGround(0, ZONES[0]);
    for (let i = 0; i < state.leaves.length; i += 1) {
      const leaf = state.leaves[i];
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(leaf.sway);
      ctx.fillStyle = leaf.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, leaf.size, leaf.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawGobbleFarmer(state, 96, GROUND_Y, 1.15);
    drawGobbleTurkey(state, 1080, GROUND_Y, 1.7, 'run');
    // Title, bouncing gently.
    const bounce = Math.sin(state.time * 2.2) * 6;
    ctx.textAlign = 'center';
    ctx.font = 'bold 118px sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#6b3a12';
    ctx.strokeText('GOBBLE RUN', 640, 210 + bounce);
    ctx.fillStyle = '#ff8c1a';
    ctx.fillText('GOBBLE RUN', 640, 210 + bounce);
    ctx.font = 'bold 34px sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#6b3a12';
    ctx.strokeText('THE GREAT THANKSGIVING ESCAPE', 640, 268 + bounce);
    ctx.fillStyle = '#fff3c4';
    ctx.fillText('THE GREAT THANKSGIVING ESCAPE', 640, 268 + bounce);
    // How to play.
    ctx.fillStyle = 'rgba(20, 16, 10, 0.6)';
    roundRect(360, 320, 560, 150, 16);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('SPACE / CLICK — JUMP        ↓ / S — SLIDE', 640, 360);
    ctx.font = '26px sans-serif';
    ctx.fillText('Dodge fences, ovens and knives. Grab corn.', 640, 402);
    ctx.fillText('Outrun the farmer. Reach the forest at 1200 m!', 640, 440);
    // Start button.
    buttons.start = { x: 490, y: 510, width: 300, height: 76 };
    const pulse = 1 + Math.sin(state.time * 3) * 0.03;
    ctx.save();
    ctx.translate(640, 548);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#2f9e44';
    roundRect(-150, -38, 300, 76, 18);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('▶  START RUN', 0, 2);
    ctx.restore();
    ctx.textBaseline = 'alphabetic';
    if (state.best > 0) {
      ctx.fillStyle = '#fff3c4';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('BEST SCORE: ' + state.best.toLocaleString('en-US'), 640, 630);
    }
    ctx.font = '22px sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillText('A completely original game — art, sound and code, all made for this bounty.', 640, 760);
    ctx.textAlign = 'left';
  }

  function drawGobbleForestScene(state) {
    // The escaped screen's own backdrop: the safe forest, not the kitchen
    // the turkey just ran through. Sunbeams, tall trees, soft grass.
    const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    gradient.addColorStop(0, '#8fd0ff');
    gradient.addColorStop(0.55, '#cfeec0');
    gradient.addColorStop(0.56, '#5d8a4a');
    gradient.addColorStop(1, '#4a7038');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.fillStyle = 'rgba(255, 243, 196, 0.28)';
    for (let i = 0; i < 3; i += 1) {
      ctx.save();
      ctx.translate(300 + i * 320, 0);
      ctx.rotate(0.22 + i * 0.06);
      ctx.fillRect(-34, -40, 68, 700);
      ctx.restore();
    }
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(1080, 110, 52, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 7; i += 1) {
      drawGobbleTree(60 + i * 190, GROUND_Y + 40, i % 2 === 0);
    }
    ctx.fillStyle = '#5d8a4a';
    ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
    drawGobbleTurkey(state, 250, GROUND_Y, 1.7, 'run');
  }

  function drawGobbleEndScreen(state, escaped) {
    if (escaped) drawGobbleForestScene(state);
    else drawGobbleWorldScene(state);
    ctx.fillStyle = escaped ? 'rgba(20, 60, 20, 0.45)' : 'rgba(80, 10, 10, 0.55)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    ctx.font = 'bold 110px sans-serif';
    ctx.lineWidth = 10;
    if (escaped) {
      ctx.strokeStyle = '#14532d';
      ctx.strokeText('ESCAPED!', 640, 220);
      ctx.fillStyle = '#7ec850';
      ctx.fillText('ESCAPED!', 640, 220);
      ctx.font = 'bold 32px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('You made it to the forest — no Thanksgiving dinner for you!', 640, 280);
    } else {
      ctx.strokeStyle = '#5b0f0f';
      ctx.strokeText('CAUGHT!', 640, 220);
      ctx.fillStyle = '#e63946';
      ctx.fillText('CAUGHT!', 640, 220);
      ctx.font = 'bold 32px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('The farmer got you — Thanksgiving dinner awaits…', 640, 280);
    }
    ctx.fillStyle = 'rgba(20, 16, 10, 0.6)';
    roundRect(430, 330, 420, 130, 16);
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('SCORE  ' + state.score.toLocaleString('en-US'), 640, 378);
    ctx.fillStyle = '#ffffff';
    ctx.font = '26px sans-serif';
    ctx.fillText('Distance  ' + Math.floor(state.distance) + ' m    •    Best  ' + state.best.toLocaleString('en-US'), 640, 424);
    buttons.again = { x: 490, y: 500, width: 300, height: 76 };
    ctx.fillStyle = '#2f9e44';
    roundRect(buttons.again.x, buttons.again.y, buttons.again.width, buttons.again.height, 18);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('↻  PLAY AGAIN', 640, 539);
    ctx.textBaseline = 'alphabetic';
    ctx.font = '22px sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillText('Press R or click the button to run again', 640, 620);
    ctx.textAlign = 'left';
  }

  function drawGobblePausedScreen(state) {
    drawGobbleWorldScene(state);
    ctx.fillStyle = 'rgba(10, 10, 10, 0.55)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 84px sans-serif';
    ctx.fillText('PAUSED', 640, 360);
    ctx.font = '30px sans-serif';
    ctx.fillText('Press P to keep running  •  M to mute  •  R to restart', 640, 430);
    ctx.textAlign = 'left';
  }

  function draw(state) {
    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    buttons.start = null;
    buttons.again = null;
    if (state.screen === SCREEN_TITLE) {
      drawGobbleTitleScreen(state);
    } else if (state.screen === SCREEN_PAUSED) {
      drawGobblePausedScreen(state);
      drawGobbleHud(state);
    } else if (state.screen === SCREEN_CAUGHT) {
      drawGobbleEndScreen(state, false);
    } else if (state.screen === SCREEN_ESCAPED) {
      drawGobbleEndScreen(state, true);
    } else {
      drawGobbleWorldScene(state);
      drawGobbleHud(state);
    }
    return buttons;
  }

  return { draw, buttons };
}
