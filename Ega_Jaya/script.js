const STORAGE_KEY = "ega-jaya-products-v1";
const CATALOG_SEED_KEY = `${STORAGE_KEY}-seed-version`;
const CATALOG_SEED_VERSION = "3";

const initialProducts = [
  { id: "kentang", name: "Kentang", category: "Sayuran", unit: "kg", price: 18000, emoji: "🥔" },
  { id: "wortel", name: "Wortel", category: "Sayuran", unit: "kg", price: 16000, emoji: "🥕" },
  { id: "jahe", name: "Jahe", category: "Sayuran", unit: "kg", price: 32000, emoji: "🫚" },
  { id: "pisang", name: "Pisang", category: "Buah", unit: "sisir", price: 25000, emoji: "🍌" },
  { id: "kangkung", name: "Kangkung", category: "Sayuran", unit: "ikat", price: 5000, emoji: "🥬" },
  { id: "kol", name: "Kol", category: "Sayuran", unit: "kg", price: 12000, emoji: "🥬" },
  { id: "kacang-panjang", name: "Kacang Panjang", category: "Sayuran", unit: "ikat", price: 8000, emoji: "🫛" },
  { id: "cabai-merah", name: "Cabai Merah", category: "Sayuran", unit: "kg", price: 45000, emoji: "🌶️" },
  { id: "labu", name: "Labu", category: "Sayuran", unit: "kg", price: 14000, emoji: "🎃" },
  { id: "jagung", name: "Jagung", category: "Sayuran", unit: "buah", price: 5000, emoji: "🌽" },
  { id: "telur", name: "Telur", category: "Bahan pangan", unit: "kg", price: 30000, emoji: "🥚" },
  { id: "timun", name: "Timun", category: "Sayuran", unit: "kg", price: 10000, emoji: "🥒" },
  { id: "tomat", name: "Tomat", category: "Sayuran", unit: "kg", price: 14000, emoji: "🍅" },
  { id: "bawang-merah", name: "Bawang Merah", category: "Sayuran", unit: "kg", price: 38000, emoji: "🧅" },
  { id: "bawang-putih", name: "Bawang Putih", category: "Sayuran", unit: "kg", price: 36000, emoji: "🧄" },
  { id: "pepaya", name: "Pepaya", category: "Buah", unit: "buah", price: 15000, emoji: "🍈" }
];

const productBackgrounds = ["#eef0e2", "#f3eee1", "#e7eee2", "#f5eedb", "#e7eee5", "#e9eedf", "#edf0df", "#f3e8df"];
const allowedCategories = ["Sayuran", "Buah", "Bahan pangan"];
const allowedUnits = ["kg", "ikat", "butir", "buah", "pack", "sisir"];
const allowedImageTypes = ["image/jpeg", "image/png", "image/webp"];

const productGrid = document.querySelector("#product-grid");
const manageList = document.querySelector("#manage-list");
const form = document.querySelector("#product-form");
const formMessage = document.querySelector("#form-message");
const toast = document.querySelector("#toast");
const imageInput = document.querySelector("#product-image");
const imagePreview = document.querySelector("#image-preview");
let storageWarning = "";
let products = loadProducts();
let activeCategory = "Semua";
let searchTerm = "";
let toastTimer;
let previewObjectUrl = "";

function isValidProduct(product) {
  return product &&
    typeof product.id === "string" &&
    typeof product.name === "string" &&
    product.name.trim().length > 0 &&
    allowedCategories.includes(product.category) &&
    allowedUnits.includes(product.unit) &&
    Number.isFinite(product.price) &&
    product.price >= 0 &&
    typeof product.emoji === "string" &&
    (product.image === undefined || (
      typeof product.image === "string" &&
      product.image.length <= 1300000 &&
      /^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(product.image)
    ));
}

function persistCatalogSeed(seedProducts) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seedProducts));
    localStorage.setItem(CATALOG_SEED_KEY, CATALOG_SEED_VERSION);
    return true;
  } catch (error) {
    console.error("Gagal menyimpan katalog awal ke browser:", error);
    storageWarning = "Katalog dimuat, tetapi penyimpanan browser tidak tersedia. Perubahan mungkin tidak tersimpan.";
    return false;
  }
}

function loadProducts() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      const seedProducts = [...initialProducts];
      persistCatalogSeed(seedProducts);
      return seedProducts;
    }
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed) || !parsed.every(isValidProduct)) {
      throw new Error("Data produk tersimpan memiliki format yang tidak valid.");
    }
    if (parsed.length === 0) {
      const seedProducts = [...initialProducts];
      persistCatalogSeed(seedProducts);
      return seedProducts;
    }
    if (localStorage.getItem(CATALOG_SEED_KEY) === CATALOG_SEED_VERSION) return parsed;

    const storedIds = new Set(parsed.map((product) => product.id));
    const updatedProducts = [
      ...parsed,
      ...initialProducts.filter((product) => !storedIds.has(product.id))
    ];
    persistCatalogSeed(updatedProducts);
    return updatedProducts;
  } catch (error) {
    console.error("Gagal memuat data produk dari localStorage:", error);
    storageWarning = "Penyimpanan browser bermasalah. Katalog awal dimuat sementara.";
    return [...initialProducts];
  }
}

function saveProducts(nextProducts) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextProducts));
    return true;
  } catch (error) {
    console.error("Gagal menyimpan data produk ke localStorage:", error);
    showToast("Data gagal disimpan. Periksa ruang penyimpanan browser Anda.");
    return false;
  }
}

function formatPrice(price) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(price);
}

function getVisibleProducts() {
  return products.filter((product) => {
    const matchesCategory = activeCategory === "Semua" || product.category === activeCategory;
    const matchesSearch = product.name.toLocaleLowerCase("id-ID").includes(searchTerm);
    return matchesCategory && matchesSearch;
  });
}

function renderProducts() {
  const visibleProducts = getVisibleProducts();
  productGrid.replaceChildren();
  document.querySelector("#empty-state").hidden = visibleProducts.length > 0;
  document.querySelector("#all-count").textContent = products.length;

  visibleProducts.forEach((product, index) => {
    const card = document.createElement("article");
    card.className = "product-card";
    card.innerHTML = `
      <div class="product-visual" style="--product-bg: ${productBackgrounds[index % productBackgrounds.length]}">
        <span class="product-index">${String(index + 1).padStart(2, "0")} / ${String(visibleProducts.length).padStart(2, "0")}</span>
        <span class="product-category">${escapeHtml(product.category)}</span>
        ${product.image
          ? `<img class="product-image" src="${product.image}" alt="${escapeHtml(product.name)}">`
          : `<span class="product-emoji" aria-hidden="true">${escapeHtml(product.emoji)}</span>`}
      </div>
      <div class="product-info">
        <h3>${escapeHtml(product.name)}</h3>
        <div class="product-meta">
          <span class="product-price">${formatPrice(product.price)}</span>
          <span class="product-unit">/ ${escapeHtml(product.unit)}</span>
        </div>
        <div class="product-action" data-action-for="${escapeHtml(product.id)}"></div>
      </div>`;
    card.querySelector(".product-action").innerHTML = cardActionHtml(product);
    productGrid.append(card);
  });

  document.querySelectorAll(".filter-tab").forEach((tab) => {
    const count = products.filter((product) => tab.dataset.category === "Semua" || product.category === tab.dataset.category).length;
    const countLabel = tab.querySelector("span");
    if (countLabel) countLabel.textContent = count;
  });
  renderCart();
}

function renderManageList() {
  manageList.replaceChildren();
  document.querySelector("#manage-count").textContent = `${products.length} produk`;

  products.forEach((product) => {
    const row = document.createElement("div");
    row.className = "manage-item";
    row.innerHTML = `
      ${product.image
        ? `<img class="manage-item-emoji" src="${product.image}" alt="">`
        : `<span class="manage-item-emoji" aria-hidden="true">${escapeHtml(product.emoji)}</span>`}
      <span class="manage-item-info"><strong>${escapeHtml(product.name)}</strong><span>${escapeHtml(product.category)} · per ${escapeHtml(product.unit)}</span></span>
      <span class="manage-item-price">${formatPrice(product.price)}</span>
      <span class="manage-item-actions">
        <button type="button" data-action="edit" data-id="${escapeHtml(product.id)}" aria-label="Ubah ${escapeHtml(product.name)}">Ubah</button>
        <button type="button" data-action="delete" data-id="${escapeHtml(product.id)}" aria-label="Hapus ${escapeHtml(product.name)}">Hapus</button>
      </span>`;
    manageList.append(row);
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

function updateImagePreview(source, emoji) {
  imagePreview.replaceChildren();
  if (source) {
    const image = document.createElement("img");
    image.src = source;
    image.alt = "Pratinjau foto produk";
    imagePreview.append(image);
  } else {
    const icon = document.createElement("span");
    icon.className = "image-preview-emoji";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = emoji;
    imagePreview.append(icon);
    const label = document.createElement("span");
    label.textContent = "Pratinjau foto produk";
    imagePreview.append(label);
  }
}

function releasePreviewObjectUrl() {
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = "";
  }
}

function compressProductImage(file) {
  return new Promise((resolve, reject) => {
    if (!allowedImageTypes.includes(file.type)) {
      reject(new Error("Pilih gambar berformat JPG, PNG, atau WEBP."));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      reject(new Error("Ukuran gambar maksimal 8 MB."));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      try {
        const scale = Math.min(1, 900 / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/webp", 0.78);
        if (dataUrl.length > 1200000) {
          reject(new Error("Gambar masih terlalu besar setelah dikompres. Pilih gambar yang lebih kecil."));
          return;
        }
        resolve(dataUrl);
      } catch (error) {
        reject(new Error("Gambar tidak dapat diproses. Coba file gambar lain."));
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Gambar tidak dapat dibuka. Coba file gambar lain."));
    };
    image.src = objectUrl;
  });
}

function resetForm() {
  form.reset();
  releasePreviewObjectUrl();
  updateImagePreview("", "🥬");
  document.querySelector("#product-id").value = "";
  document.querySelector("#form-title").textContent = "Tambah produk";
  document.querySelector("#save-product").innerHTML = 'Simpan produk <span aria-hidden="true">↗</span>';
  document.querySelector("#cancel-edit").hidden = true;
  formMessage.textContent = "";
}

document.querySelectorAll(".filter-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    activeCategory = tab.dataset.category;
    document.querySelectorAll(".filter-tab").forEach((item) => item.classList.toggle("active", item === tab));
    renderProducts();
  });
});

document.querySelector("#product-search").addEventListener("input", (event) => {
  searchTerm = event.target.value.trim().toLocaleLowerCase("id-ID");
  renderProducts();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  submitProduct();
});

async function submitProduct() {
  const id = document.querySelector("#product-id").value;
  const name = document.querySelector("#product-name").value.trim();
  const category = document.querySelector("#product-category").value;
  const unit = document.querySelector("#product-unit").value;
  const price = Number(document.querySelector("#product-price").value);

  if (!name || !allowedCategories.includes(category) || !allowedUnits.includes(unit) || !Number.isFinite(price) || price < 0) {
    formMessage.textContent = "Periksa kembali nama, kategori, satuan, dan harga produk.";
    return;
  }

  let uploadedImage;
  if (imageInput.files[0]) {
    try {
      uploadedImage = await compressProductImage(imageInput.files[0]);
    } catch (error) {
      formMessage.textContent = error.message;
      return;
    }
  }

  const existing = id ? products.find((product) => product.id === id) : null;
  if (id) {
    if (!existing) {
      formMessage.textContent = "Produk tidak ditemukan. Muat ulang halaman lalu coba kembali.";
      return;
    }
    const nextProducts = products.map((product) => product.id === id
      ? { ...product, name, category, unit, price, ...(uploadedImage ? { image: uploadedImage } : {}) }
      : product);
    if (!saveProducts(nextProducts)) return;
    products = nextProducts;
  } else {
    const nextProducts = [{
      id: `produk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      category,
      unit,
      price,
      emoji: category === "Buah" ? "🍈" : category === "Bahan pangan" ? "🛒" : "🥬",
      ...(uploadedImage ? { image: uploadedImage } : {})
    }, ...products];
    if (!saveProducts(nextProducts)) return;
    products = nextProducts;
  }

  renderProducts();
  renderManageList();
  resetForm();
  showToast(id ? "Produk berhasil diperbarui." : "Produk berhasil ditambahkan.");
}

manageList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const product = products.find((item) => item.id === button.dataset.id);
  if (!product) {
    showToast("Produk tidak ditemukan.");
    return;
  }

  if (button.dataset.action === "edit") {
    document.querySelector("#product-id").value = product.id;
    document.querySelector("#product-name").value = product.name;
    document.querySelector("#product-category").value = product.category;
    document.querySelector("#product-unit").value = product.unit;
    document.querySelector("#product-price").value = product.price;
    imageInput.value = "";
    releasePreviewObjectUrl();
    updateImagePreview(product.image, product.emoji);
    document.querySelector("#form-title").textContent = `Ubah produk: ${product.name}`;
    document.querySelector("#save-product").innerHTML = 'Simpan perubahan <span aria-hidden="true">↗</span>';
    document.querySelector("#cancel-edit").hidden = false;
    formMessage.textContent = "";
    document.querySelector("#product-name").focus();
    document.querySelector("#kelola").scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }

  if (button.dataset.action === "delete" && window.confirm(`Hapus produk "${product.name}" dari katalog?`)) {
    const nextProducts = products.filter((item) => item.id !== product.id);
    if (!saveProducts(nextProducts)) return;
    products = nextProducts;
    renderProducts();
    renderManageList();
    if (document.querySelector("#product-id").value === product.id) resetForm();
    showToast(`${product.name} berhasil dihapus.`);
  }
});

imageInput.addEventListener("change", () => {
  const file = imageInput.files[0];
  formMessage.textContent = "";
  releasePreviewObjectUrl();
  if (!file) {
    const current = products.find((product) => product.id === document.querySelector("#product-id").value);
    updateImagePreview(current && current.image, current ? current.emoji : "🥬");
    return;
  }
  if (!allowedImageTypes.includes(file.type) || file.size > 8 * 1024 * 1024) {
    imageInput.value = "";
    const current = products.find((product) => product.id === document.querySelector("#product-id").value);
    updateImagePreview(current && current.image, current ? current.emoji : "🥬");
    formMessage.textContent = file.size > 8 * 1024 * 1024
      ? "Ukuran gambar maksimal 8 MB."
      : "Pilih gambar berformat JPG, PNG, atau WEBP.";
    return;
  }
  previewObjectUrl = URL.createObjectURL(file);
  updateImagePreview(previewObjectUrl, "");
});

document.querySelector("#cancel-edit").addEventListener("click", resetForm);

const menuToggle = document.querySelector("#menu-toggle");
menuToggle.addEventListener("click", () => {
  const isOpen = document.querySelector("#main-nav").classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Tutup navigasi" : "Buka navigasi");
});

document.querySelectorAll("#main-nav a").forEach((link) => {
  link.addEventListener("click", () => {
    document.querySelector("#main-nav").classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Buka navigasi");
  });
});


/* ============================================================
   KERANJANG & PESANAN VIA WHATSAPP
   ============================================================ */
const SELLER_WHATSAPP = "6285217910069"; // nomor penjual, format internasional tanpa + atau 0 di depan
const CART_KEY = "ega-jaya-cart-v1";
const BUYER_KEY = "ega-jaya-buyer-v1";
const MAX_QTY = 999;

const cartFab = document.querySelector("#cart-fab");
const cartOverlay = document.querySelector("#cart-overlay");
const cartPanel = document.querySelector("#cart-panel");
const cartItemsEl = document.querySelector("#cart-items");
const cartForm = document.querySelector("#cart-form");
let cart = loadCart();
let cartFocusTarget = null;

function loadCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_KEY) || "{}");
    const clean = {};
    Object.keys(parsed).forEach((id) => {
      const qty = Number(parsed[id]);
      if (Number.isFinite(qty) && qty > 0) clean[id] = Math.min(qty, MAX_QTY);
    });
    return clean;
  } catch (error) {
    return {};
  }
}

function saveCart() {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (error) { /* keranjang tetap jalan tanpa penyimpanan */ }
}

function qtyStep(unit) { return unit === "kg" ? 0.5 : 1; }

function formatQty(qty) {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(qty);
}

function plainPrice(value) {
  return formatPrice(value).replace(/\u00a0/g, " ");
}

function cardActionHtml(product) {
  const qty = cart[product.id] || 0;
  const id = escapeHtml(product.id);
  if (!qty) {
    return `<button class="add-button" type="button" data-cart="add" data-id="${id}">Tambah ke keranjang</button>`;
  }
  return `<div class="qty-stepper" role="group" aria-label="Jumlah ${escapeHtml(product.name)}">
      <button type="button" data-cart="dec" data-id="${id}" aria-label="Kurangi ${escapeHtml(product.name)}">−</button>
      <span>${formatQty(qty)} ${escapeHtml(product.unit)}</span>
      <button type="button" data-cart="inc" data-id="${id}" aria-label="Tambah ${escapeHtml(product.name)}">+</button>
    </div>`;
}

function refreshCardAction(id) {
  const product = products.find((item) => item.id === id);
  if (!product) return;
  const slot = Array.from(productGrid.querySelectorAll("[data-action-for]")).find((el) => el.dataset.actionFor === id);
  if (slot) slot.innerHTML = cardActionHtml(product);
}

function setQty(id, qty) {
  const product = products.find((item) => item.id === id);
  if (!product) return;
  const next = Math.min(Math.round(qty * 10) / 10, MAX_QTY);
  if (next <= 0) delete cart[id]; else cart[id] = next;
  saveCart();
  refreshCardAction(id);
  renderCart();
}

function getCartLines() {
  return products
    .filter((product) => cart[product.id] > 0)
    .map((product) => ({ product, qty: cart[product.id], subtotal: product.price * cart[product.id] }));
}

function renderCart() {
  // buang produk yang sudah dihapus dari katalog
  let pruned = false;
  Object.keys(cart).forEach((id) => {
    if (!products.some((product) => product.id === id)) { delete cart[id]; pruned = true; }
  });
  if (pruned) saveCart();

  const lines = getCartLines();
  const total = lines.reduce((sum, line) => sum + line.subtotal, 0);

  cartFab.hidden = lines.length === 0;
  document.querySelector("#cart-fab-count").textContent = lines.length;
  document.querySelector("#cart-fab-total").textContent = formatPrice(total);
  document.querySelector("#cart-total").textContent = formatPrice(total);
  document.querySelector("#cart-sub").textContent = lines.length ? `${lines.length} produk dipilih` : "Belum ada produk";
  document.querySelector("#cart-send").disabled = lines.length === 0;
  document.querySelector("#cart-clear").hidden = lines.length === 0;

  cartItemsEl.replaceChildren();
  if (!lines.length) {
    const empty = document.createElement("p");
    empty.className = "cart-empty";
    empty.textContent = "Keranjang masih kosong. Pilih produk lalu tekan “Tambah ke keranjang”.";
    cartItemsEl.append(empty);
  }
  lines.forEach(({ product, qty, subtotal }) => {
    const id = escapeHtml(product.id);
    const row = document.createElement("div");
    row.className = "cart-item";
    row.innerHTML = `
      <div class="cart-item-info">
        <strong>${escapeHtml(product.name)}</strong>
        <span>${formatPrice(product.price)} / ${escapeHtml(product.unit)}</span>
      </div>
      <div class="qty-stepper" role="group" aria-label="Jumlah ${escapeHtml(product.name)}">
        <button type="button" data-cart="dec" data-id="${id}" aria-label="Kurangi ${escapeHtml(product.name)}">−</button>
        <span>${formatQty(qty)} ${escapeHtml(product.unit)}</span>
        <button type="button" data-cart="inc" data-id="${id}" aria-label="Tambah ${escapeHtml(product.name)}">+</button>
      </div>
      <div class="cart-item-side">
        <strong>${formatPrice(subtotal)}</strong>
        <button type="button" class="cart-remove" data-cart="remove" data-id="${id}" aria-label="Hapus ${escapeHtml(product.name)} dari keranjang">Hapus</button>
      </div>`;
    cartItemsEl.append(row);
  });

  if (cartFocusTarget) {
    const target = Array.from(cartItemsEl.querySelectorAll("button[data-cart]"))
      .find((btn) => btn.dataset.id === cartFocusTarget.id && btn.dataset.cart === cartFocusTarget.action);
    if (target) target.focus();
    cartFocusTarget = null;
  }
}

function handleCartClick(event) {
  const button = event.target.closest("button[data-cart]");
  if (!button) return;
  const id = button.dataset.id;
  const product = products.find((item) => item.id === id);
  if (!product) return;
  const current = cart[id] || 0;
  const step = qtyStep(product.unit);
  const action = button.dataset.cart;
  if (cartPanel.contains(button)) cartFocusTarget = { id, action: action === "remove" ? "inc" : action };

  if (action === "add") {
    setQty(id, 1);
    showToast(`${product.name} masuk keranjang.`);
    const slot = Array.from(productGrid.querySelectorAll("[data-action-for]")).find((el) => el.dataset.actionFor === id);
    const plus = slot && slot.querySelector('[data-cart="inc"]');
    if (plus) plus.focus();
  }
  if (action === "inc") setQty(id, current + step);
  if (action === "dec") setQty(id, current - step);
  if (action === "remove") { cartFocusTarget = null; setQty(id, 0); }
}

productGrid.addEventListener("click", handleCartClick);
cartItemsEl.addEventListener("click", handleCartClick);

function openCart() {
  cartOverlay.hidden = false;
  cartPanel.hidden = false;
  document.body.classList.add("cart-open");
  document.querySelector("#cart-close").focus();
}

function closeCart() {
  cartOverlay.hidden = true;
  cartPanel.hidden = true;
  document.body.classList.remove("cart-open");
  if (!cartFab.hidden) cartFab.focus();
}

cartFab.addEventListener("click", openCart);
cartOverlay.addEventListener("click", closeCart);
document.querySelector("#cart-close").addEventListener("click", closeCart);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !cartPanel.hidden) closeCart();
});

document.querySelector("#cart-clear").addEventListener("click", () => {
  if (!window.confirm("Kosongkan semua produk di keranjang?")) return;
  const ids = Object.keys(cart);
  cart = {};
  saveCart();
  ids.forEach(refreshCardAction);
  renderCart();
  showToast("Keranjang dikosongkan.");
});

function buildOrderMessage({ name, address, note }, lines, total) {
  const rows = lines.map(({ product, qty, subtotal }, index) =>
    `${index + 1}. ${product.name} - ${formatQty(qty)} ${product.unit} x ${plainPrice(product.price)} = ${plainPrice(subtotal)}`);
  const parts = [
    "Halo CV. Ega Jaya, saya ingin memesan:",
    "",
    `Nama pembeli: ${name}`
  ];
  if (address) parts.push(`Alamat: ${address}`);
  parts.push("", "Daftar pesanan:", ...rows, "", `Total: ${plainPrice(total)}`);
  if (note) parts.push("", `Catatan: ${note}`);
  parts.push("", "Mohon konfirmasi ketersediaan dan ongkos kirim. Terima kasih.");
  return parts.join("\n");
}

try {
  const savedBuyer = JSON.parse(localStorage.getItem(BUYER_KEY) || "{}");
  if (typeof savedBuyer.name === "string") document.querySelector("#buyer-name").value = savedBuyer.name.slice(0, 40);
  if (typeof savedBuyer.address === "string") document.querySelector("#buyer-address").value = savedBuyer.address.slice(0, 200);
} catch (error) { /* abaikan data pembeli yang rusak */ }

cartForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const lines = getCartLines();
  if (!lines.length) { showToast("Keranjang masih kosong."); return; }

  const buyer = {
    name: document.querySelector("#buyer-name").value.trim(),
    address: document.querySelector("#buyer-address").value.trim(),
    note: document.querySelector("#buyer-note").value.trim()
  };
  if (!buyer.name) { document.querySelector("#buyer-name").focus(); showToast("Isi nama pembeli terlebih dahulu."); return; }

  try { localStorage.setItem(BUYER_KEY, JSON.stringify({ name: buyer.name, address: buyer.address })); } catch (error) { /* tidak wajib */ }

  const total = lines.reduce((sum, line) => sum + line.subtotal, 0);
  const url = `https://wa.me/${SELLER_WHATSAPP}?text=${encodeURIComponent(buildOrderMessage(buyer, lines, total))}`;
  const opened = window.open(url, "_blank");
  if (opened) opened.opener = null; else window.location.href = url;
  showToast("WhatsApp dibuka. Tekan kirim di sana untuk menyelesaikan pesanan.");
});

document.querySelector("#current-year").textContent = new Date().getFullYear();
renderProducts();
renderManageList();
if (storageWarning) showToast(storageWarning);