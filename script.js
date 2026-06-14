// ── Built-in demo images ──
const builtinImages = [
  { id: "b0",  src: "https://picsum.photos/id/10/800/600",  title: "Forest Path",    category: "nature" },
  { id: "b1",  src: "https://picsum.photos/id/29/600/800",  title: "Mountain Lake",  category: "nature" },
  { id: "b2",  src: "https://picsum.photos/id/37/700/500",  title: "River Bend",     category: "nature" },
  { id: "b3",  src: "https://picsum.photos/id/43/500/700",  title: "Coastline",      category: "nature" },
  { id: "b4",  src: "https://picsum.photos/id/57/800/500",  title: "Downtown",       category: "city" },
  { id: "b5",  src: "https://picsum.photos/id/66/600/700",  title: "Neon Streets",   category: "city" },
  { id: "b6",  src: "https://picsum.photos/id/72/700/800",  title: "Skyline",        category: "city" },
  { id: "b7",  src: "https://picsum.photos/id/84/800/600",  title: "Bridge at Dusk", category: "city" },
  { id: "b8",  src: "https://picsum.photos/id/91/600/800",  title: "Portrait I",     category: "people" },
  { id: "b9",  src: "https://picsum.photos/id/64/500/700",  title: "Street Scene",   category: "people" },
  { id: "b10", src: "https://picsum.photos/id/177/700/500", title: "Gathering",      category: "people" },
  { id: "b11", src: "https://picsum.photos/id/160/800/500", title: "Light Study",    category: "abstract" },
  { id: "b12", src: "https://picsum.photos/id/152/600/700", title: "Waves",          category: "abstract" },
  { id: "b13", src: "https://picsum.photos/id/199/500/600", title: "Geometry",       category: "abstract" },
  { id: "b14", src: "https://picsum.photos/id/185/800/600", title: "Sunrise",        category: "nature" },
  { id: "b15", src: "https://picsum.photos/id/108/600/800", title: "Alley Way",      category: "city" },
];

// ── User images (loaded from IndexedDB) ──
let userImages = [];
function allImages() { return [...builtinImages, ...userImages]; }

// ── IndexedDB ──
const DB_NAME = "galleryDB";
const DB_VERSION = 1;
const STORE_NAME = "userImages";

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror = (e) => reject(e.target.error);
  });
}

async function loadUserImages() {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const all = await new Promise((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    userImages = all;
    db.close();
  } catch (e) {
    console.warn("IndexedDB load failed:", e);
  }
}

async function saveUserImage(img) {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    await new Promise((resolve, reject) => {
      const req = store.put(img);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch (e) {
    console.warn("IndexedDB save failed:", e);
  }
}

async function deleteUserImage(id) {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    await new Promise((resolve, reject) => {
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch (e) {
    console.warn("IndexedDB delete failed:", e);
  }
}

// ── State ──
let activeCategory = "all";
let lightboxIndex = -1;

const galleryEl = document.getElementById("gallery");
const lightboxEl = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxCaption = document.getElementById("lightbox-caption");

// ── Toast ──
function showToast(msg, duration = 2000) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(el._timeout);
  el._timeout = setTimeout(() => el.classList.remove("show"), duration);
}

// ── Render gallery ──
function render(category) {
  const list = allImages();
  const filtered = category === "all" ? list : list.filter((img) => img.category === category);
  galleryEl.innerHTML = "";

  if (filtered.length === 0) {
    galleryEl.innerHTML = '<div class="gallery-empty">此分类尚无作品</div>';
    return;
  }

  filtered.forEach((img) => {
    const card = document.createElement("div");
    card.className = "gallery-card";
    card.dataset.src = img.src;
    card.dataset.title = img.title;
    card.dataset.id = img.id;

    card.innerHTML = `
      <img src="${img.src}" alt="${img.title}" loading="lazy">
      <div class="card-label">
        <div class="card-title">${img.title}</div>
        <div class="card-category">${img.category}</div>
      </div>
    `;

    // Delete button for user images
    if (!img.id.startsWith("b")) {
      const delBtn = document.createElement("button");
      delBtn.className = "card-delete";
      delBtn.title = "删除这张图片";
      delBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>';
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        deleteImage(img.id);
      });
      card.appendChild(delBtn);
    }

    card.addEventListener("click", () => openLightbox(allImages().indexOf(img)));
    galleryEl.appendChild(card);
  });
}

// ── Filtering ──
document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeCategory = btn.dataset.category;
    render(activeCategory);
  });
});

// ── Upload ──
document.getElementById("upload-btn").addEventListener("click", () => {
  document.getElementById("upload-input").click();
});

document.getElementById("upload-input").addEventListener("change", async (e) => {
  const files = Array.from(e.target.files);
  if (files.length === 0) return;

  let count = 0;
  for (const file of files) {
    if (!file.type.startsWith("image/")) continue;
    try {
      const dataUrl = await readFileAsDataURL(file);
      const name = file.name.replace(/\.[^.]+$/, "");
      const img = {
        id: "u" + Date.now() + "_" + Math.random().toString(36).slice(2, 8),
        src: dataUrl,
        title: name,
        category: "user",
      };
      userImages.push(img);
      await saveUserImage(img);
      count++;
    } catch (err) {
      console.warn("Failed to read file:", file.name, err);
    }
  }

  // Reset input so re-selecting the same files works
  e.target.value = "";

  if (count > 0) {
    showToast(`成功上传 ${count} 张图片`);
    // Switch to user category to show uploads
    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
    const userBtn = document.querySelector('[data-category="user"]');
    if (userBtn) userBtn.classList.add("active");
    activeCategory = "user";
    render("user");
  } else {
    showToast("没有有效的图片文件");
  }
});

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

// ── Delete user image ──
async function deleteImage(id) {
  userImages = userImages.filter((img) => img.id !== id);
  await deleteUserImage(id);
  render(activeCategory);
  showToast("图片已删除");
}

// ── Lightbox ──
function openLightbox(index) {
  const list = allImages();
  lightboxIndex = index;
  const img = list[index];
  lightboxImg.src = img.src;
  lightboxCaption.textContent = img.title;
  lightboxEl.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  lightboxEl.classList.remove("active");
  document.body.style.overflow = "";
  lightboxImg.src = "";
}

function prevImage() {
  const list = allImages();
  lightboxIndex = (lightboxIndex - 1 + list.length) % list.length;
  const img = list[lightboxIndex];
  lightboxImg.src = img.src;
  lightboxCaption.textContent = img.title;
}

function nextImage() {
  const list = allImages();
  lightboxIndex = (lightboxIndex + 1) % list.length;
  const img = list[lightboxIndex];
  lightboxImg.src = img.src;
  lightboxCaption.textContent = img.title;
}

document.querySelector(".lightbox-close").addEventListener("click", closeLightbox);
document.querySelector(".lightbox-prev").addEventListener("click", prevImage);
document.querySelector(".lightbox-next").addEventListener("click", nextImage);

lightboxEl.addEventListener("click", (e) => {
  if (e.target === lightboxEl) closeLightbox();
});

document.addEventListener("keydown", (e) => {
  if (!lightboxEl.classList.contains("active")) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === "ArrowLeft") prevImage();
  if (e.key === "ArrowRight") nextImage();
});

// ── Drag & Drop upload on gallery area ──
galleryEl.addEventListener("dragover", (e) => {
  e.preventDefault();
  e.stopPropagation();
  galleryEl.classList.add("drag-over");
});

galleryEl.addEventListener("dragleave", (e) => {
  e.preventDefault();
  e.stopPropagation();
  galleryEl.classList.remove("drag-over");
});

galleryEl.addEventListener("drop", async (e) => {
  e.preventDefault();
  e.stopPropagation();
  galleryEl.classList.remove("drag-over");

  const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/"));
  if (files.length === 0) return;

  let count = 0;
  for (const file of files) {
    try {
      const dataUrl = await readFileAsDataURL(file);
      const name = file.name.replace(/\.[^.]+$/, "");
      const img = {
        id: "u" + Date.now() + "_" + Math.random().toString(36).slice(2, 8),
        src: dataUrl,
        title: name,
        category: "user",
      };
      userImages.push(img);
      await saveUserImage(img);
      count++;
    } catch (err) {
      console.warn("Failed to read file:", file.name, err);
    }
  }

  if (count > 0) {
    showToast(`成功上传 ${count} 张图片`);
    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
    const userBtn = document.querySelector('[data-category="user"]');
    if (userBtn) userBtn.classList.add("active");
    activeCategory = "user";
    render("user");
  }
});

// ── Init ──
(async () => {
  await loadUserImages();
  render("all");
})();
