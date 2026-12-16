"use strict";

/**
 * Interactive normalized-coordinate (0..1) drawing canvas with:
 * - brush, eraser, flood-fill, undo, clear
 * - Pointer Events (mouse, touch, pen) with scroll prevention
 * - Batched stroke emission & full history replay on reconnect/resize
 */
(function initCanvasModule() {
  const PALETTE_COLORS = [
    "#1B1446", "#FFFFFF", "#FF4D6D", "#FF7AC6",
    "#FF9F1C", "#FFD166", "#2EC4B6", "#4DE1C1",
    "#00BBF9", "#3A86FF", "#7B5CFF", "#9B5DE5",
    "#8AC926", "#6B4226", "#94A3B8", "#0F172A",
  ];

  function hexToRgba(hex) {
    const clean = hex.replace("#", "");
    const num = parseInt(clean, 16);
    return [
      (num >> 16) & 255,
      (num >> 8) & 255,
      num & 255,
      255,
    ];
  }

  function floodFill(ctx, width, height, normX, normY, fillHex) {
    const startX = Math.max(0, Math.min(width - 1, Math.floor(normX * width)));
    const startY = Math.max(0, Math.min(height - 1, Math.floor(normY * height)));

    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    const startIdx = (startY * width + startX) * 4;

    const targetR = data[startIdx];
    const targetG = data[startIdx + 1];
    const targetB = data[startIdx + 2];
    const targetA = data[startIdx + 3];

    const [fillR, fillG, fillB, fillA] = hexToRgba(fillHex);

    if (
      Math.abs(targetR - fillR) < 5 &&
      Math.abs(targetG - fillG) < 5 &&
      Math.abs(targetB - fillB) < 5 &&
      Math.abs(targetA - fillA) < 5
    ) {
      return;
    }

    const tolerance = 38;
    const matchesTarget = (idx) =>
      Math.abs(data[idx] - targetR) <= tolerance &&
      Math.abs(data[idx + 1] - targetG) <= tolerance &&
      Math.abs(data[idx + 2] - targetB) <= tolerance &&
      Math.abs(data[idx + 3] - targetA) <= tolerance;

    const visited = new Uint8Array(width * height);
    const stack = [startX, startY];

    while (stack.length > 0) {
      const y = stack.pop();
      let x = stack.pop();

      let rowPos = y * width + x;
      while (x >= 0 && !visited[rowPos] && matchesTarget(rowPos * 4)) {
        x -= 1;
        rowPos -= 1;
      }
      x += 1;
      rowPos += 1;

      let spanAbove = false;
      let spanBelow = false;

      while (x < width && !visited[rowPos] && matchesTarget(rowPos * 4)) {
        visited[rowPos] = 1;
        const p = rowPos * 4;
        data[p] = fillR;
        data[p + 1] = fillG;
        data[p + 2] = fillB;
        data[p + 3] = fillA;

        if (y > 0) {
          const abovePos = rowPos - width;
          const aboveMatch = !visited[abovePos] && matchesTarget(abovePos * 4);
          if (!spanAbove && aboveMatch) {
            stack.push(x, y - 1);
            spanAbove = true;
          } else if (spanAbove && !aboveMatch) {
            spanAbove = false;
          }
        }

        if (y < height - 1) {
          const belowPos = rowPos + width;
          const belowMatch = !visited[belowPos] && matchesTarget(belowPos * 4);
          if (!spanBelow && belowMatch) {
            stack.push(x, y + 1);
            spanBelow = true;
          } else if (spanBelow && !belowMatch) {
            spanBelow = false;
          }
        }

        x += 1;
        rowPos += 1;
      }
    }

    ctx.putImageData(imageData, 0, 0);
  }

  function drawStrokeSegment(ctx, width, height, cmd) {
    const pts = cmd.points;
    if (!pts || pts.length === 0) return;

    const scale = width / 600;
    const strokeWidth = Math.max(1.5, (cmd.size || 6) * scale);

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = cmd.tool === "eraser" ? "#FFFFFF" : cmd.color || "#1B1446";
    ctx.fillStyle = ctx.strokeStyle;

    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0].x * width, pts[0].y * height, strokeWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.beginPath();
    ctx.moveTo(pts[0].x * width, pts[0].y * height);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x * width, pts[i].y * height);
    }
    ctx.stroke();
    ctx.restore();
  }

  function renderHistoryToCanvas(canvas, history) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || 600));
    const h = Math.max(180, Math.round(rect.height || 450));

    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, w, h);

    if (!Array.isArray(history)) return;
    for (const op of history) {
      if (!op) continue;
      if (op.type === "fill" || op.tool === "fill") {
        floodFill(ctx, w, h, op.x, op.y, op.color);
      } else {
        drawStrokeSegment(ctx, w, h, op);
      }
    }
  }

  class DrawingCanvasController {
    constructor(canvasEl, onEmitDraw) {
      this.canvas = canvasEl;
      this.ctx = canvasEl.getContext("2d", { willReadFrequently: true });
      this.onEmitDraw = onEmitDraw;

      this.canDraw = false;
      this.tool = "brush";
      this.color = "#1B1446";
      this.size = 6;

      this.isDrawing = false;
      this.activePointerId = null;
      this.currentStrokeId = null;
      this.lastPoint = null;
      this.batchBuffer = [];
      this.batchTimer = null;
      this.isBatchStart = true;

      this.history = [];

      this._bindEvents();
      this.resizeAndReplay();
    }

    setCanDraw(allowed) {
      this.canDraw = Boolean(allowed);
      this.canvas.classList.toggle("readonly", !this.canDraw);
      if (!this.canDraw) {
        this._finishStroke();
      }
    }

    setTool(tool) {
      if (["brush", "eraser", "fill"].includes(tool)) {
        this.tool = tool;
      }
    }

    setColor(color) {
      this.color = color;
      if (this.tool === "eraser") {
        this.tool = "brush";
      }
    }

    setSize(size) {
      this.size = Number(size) || 6;
    }

    _getNormalizedPoint(e) {
      const rect = this.canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) / (rect.width || 1);
      const y = (e.clientY - rect.top) / (rect.height || 1);
      return {
        x: Math.max(0, Math.min(1, x)),
        y: Math.max(0, Math.min(1, y)),
      };
    }

    _bindEvents() {
      this.canvas.addEventListener("pointerdown", (e) => {
        if (!this.canDraw) return;
        e.preventDefault();

        const pt = this._getNormalizedPoint(e);

        if (this.tool === "fill") {
          const fillCmd = {
            tool: "fill",
            x: pt.x,
            y: pt.y,
            color: this.color,
          };
          this.applyRemoteCommand(fillCmd);
          this.onEmitDraw(fillCmd);
          return;
        }

        this.isDrawing = true;
        this.activePointerId = e.pointerId;
        this.currentStrokeId = `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        this.lastPoint = pt;
        this.batchBuffer = [pt];
        this.isBatchStart = true;

        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch (_err) {
          // Ignore if capture unavailable
        }

        // Draw dot immediately locally
        drawStrokeSegment(this.ctx, this.canvas.width, this.canvas.height, {
          tool: this.tool,
          color: this.color,
          size: this.size,
          points: [pt],
        });

        this.history.push({
          type: "stroke",
          strokeId: this.currentStrokeId,
          tool: this.tool,
          color: this.tool === "eraser" ? "#FFFFFF" : this.color,
          size: this.size,
          points: [pt],
        });

        this._scheduleFlush();
      });

      this.canvas.addEventListener("pointermove", (e) => {
        if (!this.isDrawing || !this.canDraw || e.pointerId !== this.activePointerId) return;
        e.preventDefault();

        const pt = this._getNormalizedPoint(e);
        if (this.lastPoint) {
          const dx = pt.x - this.lastPoint.x;
          const dy = pt.y - this.lastPoint.y;
          if (dx * dx + dy * dy < 0.000004) return;
        }

        const segPts = this.lastPoint ? [this.lastPoint, pt] : [pt];
        drawStrokeSegment(this.ctx, this.canvas.width, this.canvas.height, {
          tool: this.tool,
          color: this.color,
          size: this.size,
          points: segPts,
        });

        const lastOp = this.history[this.history.length - 1];
        if (lastOp && lastOp.type === "stroke" && lastOp.strokeId === this.currentStrokeId) {
          lastOp.points.push(pt);
        }

        this.batchBuffer.push(pt);
        this.lastPoint = pt;
        this._scheduleFlush();
      });

      const endHandler = (e) => {
        if (!this.isDrawing || e.pointerId !== this.activePointerId) return;
        e.preventDefault();
        this._finishStroke();
      };

      this.canvas.addEventListener("pointerup", endHandler);
      this.canvas.addEventListener("pointercancel", endHandler);

      // Replay cleanly on resize & phone rotation
      const handleResize = () => this.resizeAndReplay();
      window.addEventListener("resize", handleResize);
      window.addEventListener("orientationchange", () => {
        setTimeout(handleResize, 120);
      });

      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(() => this.resizeAndReplay());
        ro.observe(this.canvas.parentElement);
      }
    }

    _scheduleFlush() {
      if (this.batchTimer) return;
      this.batchTimer = setTimeout(() => {
        this.batchTimer = null;
        this._flushBatch();
      }, 24);
    }

    _flushBatch() {
      if (this.batchBuffer.length === 0) return;
      const pointsToSend = [...this.batchBuffer];
      // Keep last point as bridge for the next segment so remote strokes stay continuous
      this.batchBuffer = this.isDrawing ? [pointsToSend[pointsToSend.length - 1]] : [];

      this.onEmitDraw({
        tool: this.tool,
        color: this.tool === "eraser" ? "#FFFFFF" : this.color,
        size: this.size,
        points: pointsToSend,
        strokeId: this.currentStrokeId,
        isStart: this.isBatchStart,
      });
      this.isBatchStart = false;
    }

    _finishStroke() {
      if (this.batchTimer) {
        clearTimeout(this.batchTimer);
        this.batchTimer = null;
      }
      this.isDrawing = false;
      this._flushBatch();
      this.activePointerId = null;
      this.currentStrokeId = null;
      this.lastPoint = null;
      this.batchBuffer = [];
    }

    applyRemoteCommand(cmd) {
      if (!cmd) return;
      if (cmd.tool === "fill") {
        this.history.push({
          type: "fill",
          x: cmd.x,
          y: cmd.y,
          color: cmd.color,
        });
        floodFill(this.ctx, this.canvas.width, this.canvas.height, cmd.x, cmd.y, cmd.color);
        return;
      }

      const last = this.history[this.history.length - 1];
      if (
        !cmd.isStart &&
        cmd.strokeId &&
        last &&
        last.type === "stroke" &&
        last.strokeId === cmd.strokeId
      ) {
        last.points.push(...cmd.points);
      } else {
        this.history.push({
          type: "stroke",
          strokeId: cmd.strokeId || `r_${Date.now()}`,
          tool: cmd.tool,
          color: cmd.color,
          size: cmd.size,
          points: [...cmd.points],
        });
      }

      drawStrokeSegment(this.ctx, this.canvas.width, this.canvas.height, cmd);
    }

    setHistory(history) {
      this.history = Array.isArray(history) ? history.map((op) => ({
        ...op,
        points: op.points ? [...op.points] : undefined,
      })) : [];
      this.resizeAndReplay();
    }

    resizeAndReplay() {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }

      this.ctx.fillStyle = "#FFFFFF";
      this.ctx.fillRect(0, 0, w, h);

      for (const op of this.history) {
        if (op.type === "fill" || op.tool === "fill") {
          floodFill(this.ctx, w, h, op.x, op.y, op.color);
        } else {
          drawStrokeSegment(this.ctx, w, h, op);
        }
      }
    }
  }

  window.GameCanvas = {
    PALETTE_COLORS,
    DrawingCanvasController,
    renderHistoryToCanvas,
  };
})();
