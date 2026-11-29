const API_URL = "https://dummyjson.com/products?limit=0";
const CART_STORAGE_KEY = "amorFatiCart";
const EXCHANGE_RATE_USD_TO_NGN = 1500; // Demo display conversion; replace with current pricing before launch.

const productGrid = document.querySelector("#product-grid");
const searchInput = document.querySelector("#search-input");
const categoryFilter = document.querySelector("#category-filter");
const sortFilter = document.querySelector("#sort-filter");
const resultsLabel = document.querySelector("#results-label");
const emptyState = document.querySelector("#empty-state");
const cartDrawer = document.querySelector("#cart-drawer");
const drawerBackdrop = document.querySelector("#drawer-backdrop");
const cartItems = document.querySelector("#cart-items");
const cartEmpty = document.querySelector("#cart-empty");
const cartSummary = document.querySelector("#cart-summary");

const localProductImages = {
  "Apple MacBook Pro 14 Inch Space Grey": "images/uglybox_1(havillah).PNG",
  "Asus Zenbook Pro Dual Screen Laptop": "images/uglybox(artistic).PNG",
  "Huawei Matebook X Pro": "images/two-tone bag.jpeg",
  "Lenovo Yoga 920": "images/uglybox_2(havillah).PNG",
  "New DELL XPS 13 9300 Laptop": "images/oba.PNG",
  "Blue & Black Check Shirt": "images/ugly-box(Cyril).jpeg",
  "Gigabyte Aorus Men Tshirt" : "images/oba_2.PNG",
};

const localProductNames = {
  "Apple MacBook Pro 14 Inch Space Grey": "The Ugly Box", 
  "Asus Zenbook Pro Dual Screen Laptop": "Psychedelic Box",
  "Huawei Matebook X Pro": "Two-Tone Mini Tote Bag",
   "Blue & Black Check Shirt" :"The Fate Box",
   "New DELL XPS 13 9300 Laptop":"Full Styled Outfit",
   "Lenovo Yoga 920": "Havillah Bag",
   "Gigabyte Aorus Men Tshirt" :"Duplicated Box"
};





let products = [];
let cart = loadCart();

function loadCart() {
  try {
    const savedCart = JSON.parse(localStorage.getItem(CART_STORAGE_KEY));
    return Array.isArray(savedCart) ? savedCart : [];
  } catch (error) {
    console.warn("Could not read the saved cart:", error);
    return [];
  }
}

function saveCart() {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
}

function formatNaira(amount) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0
  }).format(amount);
}

function getStoreCategory(apiCategory) {
  if (apiCategory.includes("bag")) return "bags";
  if (apiCategory.includes("shirt") || apiCategory.includes("dress") || apiCategory.includes("tops")) return "clothing";
  if (apiCategory.includes("jewellery") || apiCategory.includes("watch") || apiCategory.includes("sunglasses")) return "accessories";
  return null;
}

function titleCase(text) {
  return text.replace(/\b\w/g, letter => letter.toUpperCase());
}

function getStoreCategory(apiCategory) {
  if (apiCategory.includes("laptop")) return "bag";
   if (apiCategory.includes("bag")) return "bag";
  if (apiCategory.includes("shirt") || apiCategory.includes("dress") || apiCategory.includes("tops")) {
    return "clothing";
  }
  if (apiCategory.includes("jewellery") || apiCategory.includes("watch") || apiCategory.includes("sunglasses")) {
    return "accessories";
  }
  return null;
}

async function loadProducts() {
  productGrid.innerHTML = '<p class="loading-message">Finding your pieces…</p>';
  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error(`Product request failed: ${response.status}`);

    const data = await response.json();
    products = data.products
      .map(product => {
        
        const category = getStoreCategory(product.category);
        return {
          id: product.id,
          name: localProductNames[product.title] || titleCase(product.title),
          description: product.description,
          category,
          categoryLabel: category ? titleCase(category) : "",
          image: localProductImages[titleCase(product.title)] || product.thumbnail || product.images?.[0],
          price: Math.round(product.price * EXCHANGE_RATE_USD_TO_NGN),
          originalPrice: product.price
        };
      })
      .filter(product => product.category && product.image);

    renderProducts();
  } catch (error) {
    console.error(error);
    productGrid.innerHTML = '<p class="loading-message">The collection could not load. Check your internet connection and refresh the page.</p>';
    resultsLabel.textContent = "Collection unavailable";
  }
}

function renderProducts() {
  const searchTerm = searchInput.value.trim().toLowerCase();
  const selectedCategory = categoryFilter.value;
  let visibleProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm) || product.description.toLowerCase().includes(searchTerm);
    const matchesCategory = selectedCategory === "all" || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (sortFilter.value === "low-high") visibleProducts.sort((a, b) => a.price - b.price);
  if (sortFilter.value === "high-low") visibleProducts.sort((a, b) => b.price - a.price);
  if (sortFilter.value === "name") visibleProducts.sort((a, b) => a.name.localeCompare(b.name));

  resultsLabel.textContent = `${visibleProducts.length} ${visibleProducts.length === 1 ? "piece" : "pieces"}`;
  emptyState.hidden = visibleProducts.length > 0;
  productGrid.innerHTML = visibleProducts.map(product => `
    <article class="product-card">
      <div class="product-image-wrap">
        <img class="product-image" src="${product.image}" alt="${escapeHTML(product.name)}" loading="lazy">
        <span class="product-tag">${escapeHTML(product.categoryLabel)}</span>
        <button class="add-button" data-add="${product.id}">ADD TO BAG&nbsp; +</button>
      </div>
      <div class="product-info">
        <div><h3 class="product-name">${escapeHTML(product.name)}</h3><p class="product-category">${escapeHTML(product.categoryLabel)}</p></div>
        <p class="product-price">${formatNaira(product.price)}</p>
      </div>
    </article>
  `).join("");
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function addToCart(productId) {
  const existingItem = cart.find(item => item.id === productId);
  if (existingItem) existingItem.quantity += 1;
  else cart.push({ id: productId, quantity: 1 });
  saveCart();
  renderCart();
  openCart();
}

function changeQuantity(productId, change) {
  const item = cart.find(cartItem => cartItem.id === productId);
  if (!item) return;
  item.quantity += change;
  if (item.quantity <= 0) cart = cart.filter(cartItem => cartItem.id !== productId);
  saveCart();
  renderCart();
}

function removeFromCart(productId) {
  cart = cart.filter(item => item.id !== productId);
  saveCart();
  renderCart();
}

function renderCart() {
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  document.querySelector("#cart-count").textContent = totalItems;
  document.querySelector("#drawer-count").textContent = `(${totalItems})`;
  const detailedItems = cart.map(item => ({ ...item, product: products.find(product => product.id === item.id) })).filter(item => item.product);
  cartEmpty.hidden = detailedItems.length > 0;
  cartSummary.hidden = detailedItems.length === 0;

  cartItems.innerHTML = detailedItems.map(({ product, quantity }) => `
    <article class="cart-row">
      <img src="${product.image}" alt="">
      <div><h3>${escapeHTML(product.name)}</h3><p>${formatNaira(product.price)} each</p>
        <div class="quantity-control"><button data-change="-1" data-id="${product.id}" aria-label="Decrease quantity">−</button><span>${quantity}</span><button data-change="1" data-id="${product.id}" aria-label="Increase quantity">+</button></div>
      </div>
      <div class="cart-row-end">${formatNaira(product.price * quantity)}<br><button class="remove-button" data-remove="${product.id}">Remove</button></div>
    </article>
  `).join("");

  const subtotal = detailedItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  document.querySelector("#cart-subtotal").textContent = formatNaira(subtotal);
}

function openCart() {
  cartDrawer.classList.add("open");
  cartDrawer.setAttribute("aria-hidden", "false");
  drawerBackdrop.hidden = false;
  document.body.classList.add("drawer-open");
  document.querySelector("#close-cart").focus();
}

function closeCart() {
  cartDrawer.classList.remove("open");
  cartDrawer.setAttribute("aria-hidden", "true");
  drawerBackdrop.hidden = true;
  document.body.classList.remove("drawer-open");
}

searchInput.addEventListener("input", renderProducts);
categoryFilter.addEventListener("change", renderProducts);
sortFilter.addEventListener("change", renderProducts);
productGrid.addEventListener("click", event => {
  const button = event.target.closest("[data-add]");
  if (button) addToCart(Number(button.dataset.add));
});
cartItems.addEventListener("click", event => {
  const changeButton = event.target.closest("[data-change]");
  const removeButton = event.target.closest("[data-remove]");
  if (changeButton) changeQuantity(Number(changeButton.dataset.id), Number(changeButton.dataset.change));
  if (removeButton) removeFromCart(Number(removeButton.dataset.remove));
});
document.querySelector("#open-cart").addEventListener("click", openCart);
document.querySelector("#close-cart").addEventListener("click", closeCart);
document.querySelector("#continue-shopping").addEventListener("click", closeCart);
drawerBackdrop.addEventListener("click", closeCart);
document.addEventListener("keydown", event => { if (event.key === "Escape") closeCart(); });
document.querySelector("#year").textContent = new Date().getFullYear();

renderCart();
loadProducts();

