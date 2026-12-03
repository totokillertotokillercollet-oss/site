const canvas = document.getElementById("canvas");
const increaseBtn = document.getElementById("increase");
const decreaseBtn = document.getElementById("decrease");
const sizeEl = document.getElementById("size-display");
const clearBtn = document.getElementById("clear");
const eraserBtn = document.getElementById("eraser");
const pensilBtn = document.getElementById("pensil");
const undoBtn = document.getElementById("undo");
const redoBtn = document.getElementById("redo");

// willReadFrequently нужен, чтобы Undo/Redo не тормозили на телефонах
const ctx = canvas.getContext("2d", { willReadFrequently: true });

const BG_COLOR = "#FCDDEC"; // Цвет фона холста
const DEFAULT_COLOR = "#FFADAD";

let size = 10;
let isPressed = false;
let color = DEFAULT_COLOR;
let isEraser = false;
let x = 0;
let y = 0;

// ---------- АДАПТАЦИЯ ПОД ЭКРАН ----------
function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;

  // Сохраняем рисунок при ресайзе
  const temp = canvas.width && canvas.height
    ? ctx.getImageData(0, 0, canvas.width, canvas.height)
    : null;

  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); 
  
  // Заливаем фоном
  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (temp) {
    ctx.putImageData(temp, 0, 0);
  }

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
}

resizeCanvas();
window.addEventListener("resize", () => {
  resizeCanvas();
  history.length = 0; 
  redoStack.length = 0;
});

// ---------- ИСТОРИЯ (UNDO/REDO) ----------
const history = [];
const redoStack = [];

function saveSnapshot() {
  history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
  if (history.length > 30) history.shift(); 
  redoStack.length = 0;
}

function restoreSnapshot(data) {
  ctx.putImageData(data, 0, 0);
}

// ---------- ЦВЕТА ----------
const colorButtons = [
  "red", "orange", "yellow", "green",
  "cyan", "blue", "purple", "pink", "white"
];

colorButtons.forEach(id => {
  const btn = document.getElementById(id);
  if (!btn) return;
  btn.addEventListener("click", () => {
    color = getComputedStyle(btn).backgroundColor;
    isEraser = false;
  });
});

// ---------- ЛАСТИК / КАРАНДАШ ----------
eraserBtn.addEventListener("click", () => { isEraser = true; });
pensilBtn.addEventListener("click", () => {
  isEraser = false;
  if (color === BG_COLOR) color = DEFAULT_COLOR;
});

// ---------- РИСОВАНИЕ ----------
function currentColor() {
  return isEraser ? BG_COLOR : color;
}

function drawCircle(cx, cy) {
  ctx.beginPath();
  ctx.arc(cx, cy, size, 0, Math.PI * 2);
  ctx.fillStyle = currentColor();
  ctx.fill();
}

function drawLine(x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = currentColor();
  ctx.lineWidth = size * 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}

// ---------- ПОЛУЧЕНИЕ КООРДИНАТ ----------
function getPos(e) {
  const rect = canvas.getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  
  return {
    x: (clientX - rect.left) * scaleX / (window.devicePixelRatio || 1),
    y: (clientY - rect.top) * scaleY / (window.devicePixelRatio || 1)
  };
}

// ---------- СОБЫТИЯ МЫШИ ----------
canvas.addEventListener("mousedown", (e) => {
  saveSnapshot();
  isPressed = true;
  const pos = getPos(e);
  x = pos.x;
  y = pos.y;
  drawCircle(x, y);
});

window.addEventListener("mouseup", () => {
  isPressed = false;
  x = 0;
  y = 0;
});

canvas.addEventListener("mousemove", (e) => {
  if (!isPressed) return;
  const pos = getPos(e);
  drawLine(x, y, pos.x, pos.y);
  x = pos.x;
  y = pos.y;
});

// ---------- СОБЫТИЯ ТАЧА (ТЕЛЕФОНЫ) ----------
canvas.addEventListener("touchstart", (e) => {
  e.preventDefault();
  saveSnapshot();
  isPressed = true;
  const pos = getPos(e);
  x = pos.x;
  y = pos.y;
  drawCircle(x, y);
}, { passive: false });

canvas.addEventListener("touchmove", (e) => {
  e.preventDefault();
  if (!isPressed) return;
  const pos = getPos(e);
  drawLine(x, y, pos.x, pos.y);
  x = pos.x;
  y = pos.y;
}, { passive: false });

canvas.addEventListener("touchend", () => {
  isPressed = false;
  x = 0;
  y = 0;
});

// ---------- РАЗМЕР КИСТИ ----------
function updateSizeOnScreen() {
  sizeEl.innerText = size;
}
updateSizeOnScreen();

increaseBtn.addEventListener("click", () => {
  size = Math.min(size + 5, 50);
  updateSizeOnScreen();
});

decreaseBtn.addEventListener("click", () => {
  size = Math.max(size - 5, 5);
  updateSizeOnScreen();
});

// ---------- ОЧИСТКА ----------
clearBtn.addEventListener("click", () => {
  saveSnapshot();
  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
});

// ---------- UNDO / REDO ----------
undoBtn.addEventListener("click", () => {
  if (history.length === 0) return;
  redoStack.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
  const prev = history.pop();
  restoreSnapshot(prev);
});

redoBtn.addEventListener("click", () => {
  if (redoStack.length === 0) return;
  history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
  const next = redoStack.pop();
  restoreSnapshot(next);
});