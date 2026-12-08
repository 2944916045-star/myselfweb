const initializeHomeEffects = (isHomeActive, motionPreference) => {
  'use strict';

  /* ── 首页方格画布 ─────────────────────── */
  var gridCanvas = document.getElementById('home-grid');
  var gridContext = gridCanvas.getContext('2d');
  var gridPalette = ['#87b9e7', '#7fcde0', '#aaa6e6'];
  var gridTiles = [],
    gridWidth = 0,
    gridHeight = 0,
    gridRatio = 0,
    gridTileSize = 0;

  function buildHomeGrid() {
    if (!gridContext) return false;
    var width = gridCanvas.clientWidth,
      height = gridCanvas.clientHeight;
    var ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    if (
      !width ||
      !height ||
      (width === gridWidth && height === gridHeight && ratio === gridRatio)
    )
      return false;
    gridWidth = width;
    gridHeight = height;
    gridRatio = ratio;
    gridCanvas.width = Math.round(width * ratio);
    gridCanvas.height = Math.round(height * ratio);
    gridContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    gridContext.lineWidth = 1.65;

    var step = Math.max(22, width / 72, height / 36);
    var columns = Math.ceil(width / step),
      rows = Math.ceil(height / step);
    var startX = (width - columns * step) / 2,
      startY = (height - rows * step) / 2;
    gridTileSize = step - 3.75;
    gridTiles = [];
    for (var row = 0; row < rows; row++) {
      for (var column = 0; column < columns; column++) {
        gridTiles.push({
          x: startX + column * step,
          y: startY + row * step,
          phaseX: Math.random() * Math.PI * 2,
          phaseY: Math.random() * Math.PI * 2,
          speed: 0.35 + Math.random() * 0.52,
          driftX: 2 + Math.random() * 4.5,
          driftY: 1.5 + Math.random() * 4.5,
          brightness: 0.08 + Math.random() * 0.08,
          color: gridPalette[Math.floor(Math.random() * gridPalette.length)],
          shiftX: 0,
          shiftY: 0,
          glow: 0,
        });
      }
    }
    return true;
  }

  function drawHomeGrid(time, animate, elapsed) {
    gridContext.clearRect(0, 0, gridWidth, gridHeight);
    var seconds = time / 1000;
    var halfSize = gridTileSize / 2,
      radius = Math.min(64, Math.max(46, gridTileSize * 2.75));
    var radiusSquared = radius * radius;
    var approach = 1 - Math.exp(-elapsed / 50),
      release = 1 - Math.exp(-elapsed / 115);
    var pointer = animate && grainPointer;
    var pointerX, pointerY;
    if (pointer) {
      var bounds = gridCanvas.getBoundingClientRect();
      pointerX = pointer.x - bounds.left;
      pointerY = pointer.y - bounds.top;
      pointer =
        pointerX >= 0 &&
        pointerX <= gridWidth &&
        pointerY >= 0 &&
        pointerY <= gridHeight;
    }
    for (var i = 0; i < gridTiles.length; i++) {
      var tile = gridTiles[i];
      var x = tile.x,
        y = tile.y,
        glimmer = 0;
      if (animate) {
        var cycle = seconds * tile.speed;
        x += Math.sin(cycle + tile.phaseX) * tile.driftX;
        y += Math.cos(cycle * 1.19 + tile.phaseY) * tile.driftY;
        glimmer = Math.pow(
          0.5 + 0.5 * Math.sin(cycle * 1.31 + tile.phaseX + tile.phaseY),
          5,
        );
        var targetX = 0,
          targetY = 0,
          targetGlow = 0,
          blend = release;
        if (pointer) {
          var dx = x + halfSize - pointerX,
            dy = y + halfSize - pointerY;
          var distanceSquared = dx * dx + dy * dy;
          if (distanceSquared < radiusSquared) {
            var falloff = 1 - Math.sqrt(distanceSquared) / radius;
            // 直接指向方格中心时亮度最明显，周围方格只轻微向外让开。
            var force = (22 * falloff * falloff) / radius;
            targetX = dx * force;
            targetY = dy * force;
            targetGlow = 0.16 * falloff * falloff;
            blend = approach;
          }
        }
        tile.shiftX += (targetX - tile.shiftX) * blend;
        tile.shiftY += (targetY - tile.shiftY) * blend;
        tile.glow += (targetGlow - tile.glow) * blend;
        x += tile.shiftX;
        y += tile.shiftY;
      } else {
        tile.shiftX = tile.shiftY = tile.glow = 0;
      }
      gridContext.strokeStyle = tile.color;
      gridContext.globalAlpha = tile.brightness + 0.14 * glimmer + tile.glow;
      gridContext.strokeRect(x, y, gridTileSize, gridTileSize);
      if (glimmer > 0.45) {
        gridContext.fillStyle = tile.color;
        gridContext.globalAlpha = 0.042 * glimmer;
        gridContext.fillRect(x, y, gridTileSize, gridTileSize);
      }
    }
    gridContext.globalAlpha = 1;
  }

  /* ── 首页颗粒画布 ─────────────────────── */
  var grainCanvas = document.getElementById('ambient-grain');
  var grainContext = grainCanvas.getContext('2d');
  var grainPalette = [
    '#d9a7ff',
    '#afa9ff',
    '#9fceff',
    '#83eaff',
    '#a1fce4',
    '#edfaff',
  ];
  var grainGroups = [],
    grainWidth = 0,
    grainHeight = 0,
    grainRatio = 0;
  var grainFrame = null,
    grainTime = 0,
    grainLastPaint = 0;
  var grainPointer = null;

  function buildAmbientGrain() {
    var width = grainCanvas.clientWidth,
      height = grainCanvas.clientHeight;
    var ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    if (
      !width ||
      !height ||
      (width === grainWidth && height === grainHeight && ratio === grainRatio)
    )
      return false;
    grainWidth = width;
    grainHeight = height;
    grainRatio = ratio;
    grainCanvas.width = Math.round(width * ratio);
    grainCanvas.height = Math.round(height * ratio);
    grainContext.setTransform(ratio, 0, 0, ratio, 0, 0);

    var narrow = width <= 720;
    var count = Math.round(
      Math.min(narrow ? 4800 : 13000, (width * height) / (narrow ? 79 : 90)),
    );
    var field = narrow
      ? {
          center: 0.54,
          curve: 0.36,
          lean: 0.16,
          gap: 0.13,
          top: -0.04,
          height: 0.49,
          core: 0.041,
          wake: 0.16,
          edge: 0.99,
          edgeWidth: 0.12,
          drift: 6,
        }
      : {
          center: 0.776,
          curve: 0.176,
          lean: 0.2,
          gap: 0.086,
          top: -0.04,
          height: 1.1,
          core: 0.023,
          wake: 0.091,
          edge: 0.84,
          edgeWidth: 0.24,
          drift: 15,
        };
    grainGroups = grainPalette.map(function () {
      return [];
    });
    for (var i = 0; i < count; i++) {
      var t = Math.random();
      var spread = Math.random() + Math.random() + Math.random() - 1.5;
      var strand = Math.random();
      var brightness = 0.17 + Math.pow(Math.random(), 1.55) * 0.75;
      var tint = Math.min(
        grainPalette.length - 2,
        Math.floor(t * 3 + Math.random() * 2),
      );
      var size = 0.55 + Math.pow(Math.random(), 2.2) * 1.35;
      var x = field.edge + field.edgeWidth * spread;
      var y = t;
      var opacity = brightness * 0.31;
      if (strand < 0.88) {
        // 一条明亮的主弧、一道收拢的内弧，以及沿弧线扩散的细尘。
        var taper = 0.34 + 0.66 * Math.sin(t * Math.PI);
        var sweep =
          field.center +
          field.curve * Math.cos((t - 0.46) * Math.PI * 1.04) -
          field.lean * (t - 0.45);
        var wave = Math.sin(t * Math.PI * 5.4);
        y = field.top + field.height * t + 0.026 * spread;
        if (strand < 0.48) {
          x = sweep + field.core * spread + 0.007 * wave;
          opacity = brightness * taper;
        } else if (strand < 0.69) {
          x =
            sweep -
            field.gap * (0.82 + 0.18 * wave) +
            field.core * 0.85 * spread;
          opacity = brightness * taper * 0.76;
        } else {
          x = sweep + field.wake * spread;
          opacity = brightness * taper * 0.48;
        }
        if (strand < 0.69 && Math.random() < 0.055) {
          tint = grainPalette.length - 1;
          size += 0.8;
          opacity = 0.9 * taper;
        }
      }
      grainGroups[tint].push({
        x: x * width,
        y: y * height,
        size: size,
        opacity: opacity,
        phase: Math.random() * Math.PI * 2,
        drift: field.drift * (0.4 + Math.random() * 0.6),
        shiftX: 0,
        shiftY: 0,
        glow: 0,
      });
    }
    return true;
  }

  function drawAmbientGrain(elapsed, settleImmediately) {
    grainContext.clearRect(0, 0, grainWidth, grainHeight);
    var flow = grainTime * 0.00026;
    var pointerFlow = grainTime * 0.0045;
    var radius = Math.min(210, Math.max(125, grainWidth * 0.16)) / 3;
    var radiusSquared = radius * radius;
    var approach = 1 - Math.exp(-elapsed / 45);
    var release = settleImmediately ? 1 : 1 - Math.exp(-elapsed / 170);
    var pointer = grainPointer;
    for (var color = 0; color < grainGroups.length; color++) {
      var group = grainGroups[color];
      grainContext.fillStyle = grainPalette[color];
      for (var i = 0; i < group.length; i++) {
        var grain = group[i];
        var angle = grain.phase + flow;
        var across = Math.cos(angle),
          along = Math.sin(angle);
        var x = grain.x + across * grain.drift;
        var y = grain.y + along * grain.drift * 0.7;
        var targetX = 0,
          targetY = 0,
          targetGlow = 0,
          blend = release;
        if (pointer) {
          // 基于自然漂移的位置计算受力，光标移开后颗粒可以回到原轨迹。
          var dx = x - pointer.x,
            dy = y - pointer.y;
          var distanceSquared = dx * dx + dy * dy;
          if (distanceSquared < radiusSquared) {
            var distance = Math.sqrt(distanceSquared);
            var distanceRatio = distance / radius;
            var strength = 1 - distanceRatio;
            var ripple = grain.phase + pointerFlow;
            // 中心和边缘的位移都收敛到零，避免把光标附近拨成空心圆。
            var displacement =
              ((68 + 20 * Math.sin(ripple)) / 3) *
              4 *
              distanceRatio *
              strength *
              strength;
            var force = displacement / Math.max(distance, 1);
            var curl = 0.32 * Math.cos(ripple);
            targetX = (dx - dy * curl) * force;
            targetY = (dy + dx * curl) * force;
            targetGlow = 0.28 * strength * strength;
            blend = approach;
          }
        }
        grain.shiftX += (targetX - grain.shiftX) * blend;
        grain.shiftY += (targetY - grain.shiftY) * blend;
        grain.glow += (targetGlow - grain.glow) * blend;
        var size = grain.size + 0.85 * grain.glow;
        grainContext.globalAlpha = Math.min(
          1,
          grain.opacity * (0.79 + 0.21 * across) + grain.glow,
        );
        grainContext.fillRect(x + grain.shiftX, y + grain.shiftY, size, size);
      }
    }
    grainContext.globalAlpha = 1;
  }

  function animateAmbientGrain(now) {
    if (now - grainLastPaint >= 32) {
      var elapsed = Math.min(50, now - grainLastPaint);
      grainTime += elapsed;
      grainLastPaint = now;
      if (grainContext) drawAmbientGrain(elapsed, false);
      if (gridContext) drawHomeGrid(grainTime, true, elapsed);
    }
    grainFrame = requestAnimationFrame(animateAmbientGrain);
  }

  function syncAmbientGrain() {
    if (!grainContext && !gridContext) return;
    var rebuilt = grainContext && buildAmbientGrain();
    var gridRebuilt = buildHomeGrid();
    var animate =
      isHomeActive() &&
      !document.hidden &&
      !(motionPreference && motionPreference.matches);
    var stopping = !animate && grainFrame !== null;
    if (!animate) clearGrainPointer();
    if (grainContext && (rebuilt || stopping)) drawAmbientGrain(0, !animate);
    if (gridContext && (gridRebuilt || stopping))
      drawHomeGrid(grainTime, animate, 0);
    if (animate && grainFrame === null) {
      grainLastPaint = performance.now();
      grainFrame = requestAnimationFrame(animateAmbientGrain);
    } else if (stopping) {
      cancelAnimationFrame(grainFrame);
      grainFrame = null;
    }
  }
  function trackGrainPointer(event) {
    if (grainFrame !== null && event.pointerType !== 'touch') {
      grainPointer = { x: event.clientX, y: event.clientY };
    }
  }
  function clearGrainPointer() {
    grainPointer = null;
  }
  window.addEventListener('pointermove', trackGrainPointer, { passive: true });
  document.documentElement.addEventListener('pointerleave', clearGrainPointer);
  window.addEventListener('pointercancel', clearGrainPointer);
  window.addEventListener('blur', clearGrainPointer);
  window.addEventListener('resize', syncAmbientGrain);
  document.addEventListener('visibilitychange', syncAmbientGrain);

  return syncAmbientGrain;
};
