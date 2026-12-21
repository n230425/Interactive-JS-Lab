"use strict";

const menuItems = [
  { id: "pesto-pasta", name: "Pesto pasta bowl", category: "Mains", price: 9.5, emoji: "🍝", color: "#f7e8d5", description: "Basil pesto, parmesan & toasted pine nuts", rating: "4.9", badge: "STUDENT FAVE", vegetarian: true },
  { id: "rainbow-bowl", name: "Rainbow power bowl", category: "Bowls", price: 11.25, emoji: "🥗", color: "#e5efd9", description: "Avocado, chickpeas, greens & lemon tahini", rating: "4.8", badge: "PLANT POWER", vegetarian: true },
  { id: "crispy-tacos", name: "Crispy fish tacos", category: "Mains", price: 10.75, emoji: "🌮", color: "#f5e7d2", description: "Two crunchy tacos with slaw & lime crema", rating: "4.7", badge: "KITCHEN PICK", vegetarian: false },
  { id: "tomato-toast", name: "Tomato garden toast", category: "Sides", price: 6.5, emoji: "🍞", color: "#f5e5dc", description: "Sourdough, whipped ricotta & sweet tomato", rating: "4.6", badge: "", vegetarian: true },
  { id: "berry-smoothie", name: "Berry good smoothie", category: "Drinks", price: 5.25, emoji: "🥤", color: "#f2e2e8", description: "Strawberry, blueberry & oat milk", rating: "4.9", badge: "FRESH BLEND", vegetarian: true },
  { id: "mac-cheese", name: "Golden mac & cheese", category: "Mains", price: 8.75, emoji: "🧀", color: "#f4edd7", description: "Creamy three-cheese sauce, crispy crumb", rating: "4.8", badge: "", vegetarian: true },
  { id: "crispy-fries", name: "Rosemary fries", category: "Sides", price: 4.5, emoji: "🍟", color: "#f3ead4", description: "Skin-on fries with rosemary sea salt", rating: "4.5", badge: "ADD A SIDE", vegetarian: true },
  { id: "iced-matcha", name: "Iced vanilla matcha", category: "Drinks", price: 5.75, emoji: "🍵", color: "#e3eddb", description: "Ceremonial matcha, vanilla & oat milk", rating: "4.8", badge: "", vegetarian: true }
];

const cart = new Map();
const validPromos = { CAMPUS10: 0.1, FRESH15: 0.15 };
let activeCategory = "All";
let activePromo = "";
let clickCount = 0;
const favoriteItems = new Set();
let revealObserver;
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const foodGrid = document.querySelector("#food-grid");
const cartLines = document.querySelector("#cart-lines");
const toastRegion = document.querySelector("#toast-region");

function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast ${type === "error" ? "error" : ""}`;
  toast.textContent = message;
  toastRegion.append(toast);
  window.setTimeout(() => toast.remove(), 3500);
}

function observeReveal(root = document) {
  const elements = root.querySelectorAll(".reveal-on-scroll:not([data-reveal-observed])");
  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    elements.forEach((element) => element.classList.add("is-visible"));
    return;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
  }
  elements.forEach((element) => {
    element.dataset.revealObserved = "true";
    revealObserver.observe(element);
  });
}

function getStoredCart() {
  try {
    const stored = JSON.parse(localStorage.getItem("crumb-cart") || "[]");
    if (!Array.isArray(stored)) return [];
    return stored.filter((entry) =>
      Array.isArray(entry) &&
      menuItems.some((item) => item.id === entry[0]) &&
      Number.isInteger(entry[1]) &&
      entry[1] > 0 &&
      entry[1] < 100
    );
  } catch (error) {
    showToast("Your saved bag couldn't be read, so we started a fresh one.", "error");
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem("crumb-cart", JSON.stringify([...cart]));
  } catch (error) {
    showToast("We couldn't save your bag in this browser.", "error");
  }
}

getStoredCart().forEach(([id, quantity]) => cart.set(id, quantity));

function renderMenu() {
  const query = document.querySelector("#menu-search").value.trim().toLowerCase();
  const filteredItems = menuItems.filter((item) => {
    const categoryMatches = activeCategory === "All" || item.category === activeCategory;
    const searchMatches = `${item.name} ${item.description} ${item.category}`.toLowerCase().includes(query);
    return categoryMatches && searchMatches;
  });
  foodGrid.innerHTML = filteredItems.map((item, index) => `
    <article class="food-card reveal-on-scroll" style="--card-index:${index}">
      <div class="food-art" style="background:${item.color}">
        <span class="food-emoji" aria-hidden="true">${item.emoji}</span>
        ${item.badge ? `<span class="food-badge">${item.badge}</span>` : ""}
        <button class="food-fav ${favoriteItems.has(item.id) ? "is-favorite" : ""}" type="button" data-favorite="${item.id}" aria-label="${favoriteItems.has(item.id) ? "Remove" : "Add"} ${item.name} ${favoriteItems.has(item.id) ? "from" : "to"} favorites" aria-pressed="${favoriteItems.has(item.id)}">♡</button>
      </div>
      <div class="food-info">
        <div class="food-name-line"><h3>${item.name}</h3><span class="food-price">${money.format(item.price)}</span></div>
        <p class="food-desc">${item.description}</p>
        <div class="food-meta"><span class="food-rating"><b>★</b> ${item.rating} · ${item.category}</span><button class="add-button" type="button" data-add="${item.id}" aria-label="Add ${item.name} to your order">+</button></div>
      </div>
    </article>
  `).join("");
  document.querySelector("#empty-menu").classList.toggle("hidden", filteredItems.length > 0);
  observeReveal(foodGrid);
}

function cartItemCount() {
  return [...cart.values()].reduce((total, quantity) => total + quantity, 0);
}

function renderCart() {
  const itemCount = cartItemCount();
  const entries = [...cart.entries()];
  const countBadge = document.querySelector("#header-cart-count");
  const previousCount = Number(countBadge.textContent);
  countBadge.textContent = String(itemCount);
  if (previousCount !== itemCount) {
    countBadge.classList.remove("bump");
    requestAnimationFrame(() => countBadge.classList.add("bump"));
  }
  document.querySelector("#order-count").textContent = `${itemCount} ${itemCount === 1 ? "item" : "items"}`;
  document.querySelector("#checkout-button").disabled = itemCount === 0;
  if (entries.length === 0) {
    cartLines.innerHTML = `<div class="cart-empty"><span class="empty-bag" aria-hidden="true">🛍️</span><strong>Your bag is taking a break</strong><span>Add something delicious to get started.</span></div>`;
  } else {
    cartLines.innerHTML = entries.map(([id, quantity]) => {
      const item = menuItems.find((menuItem) => menuItem.id === id);
      return `<div class="cart-line">
        <span class="cart-emoji" style="background:${item.color}" aria-hidden="true">${item.emoji}</span>
        <div><div class="cart-item-name">${item.name}</div><div class="cart-item-price">${money.format(item.price * quantity)}</div></div>
        <div class="quantity-control" aria-label="${item.name} quantity">
          <button type="button" data-quantity="${id}" data-change="-1" aria-label="Remove one ${item.name}">−</button>
          <span>${quantity}</span>
          <button type="button" data-quantity="${id}" data-change="1" aria-label="Add one ${item.name}">+</button>
        </div>
      </div>`;
    }).join("");
  }
  renderBill();
}

function renderBill() {
  const subtotal = [...cart.entries()].reduce((sum, [id, quantity]) => {
    const item = menuItems.find((menuItem) => menuItem.id === id);
    return sum + item.price * quantity;
  }, 0);
  const discountRate = validPromos[activePromo] || 0;
  const discount = subtotal * discountRate;
  const tax = (subtotal - discount) * 0.05;
  document.querySelector("#subtotal").textContent = money.format(subtotal);
  document.querySelector("#discount").textContent = `−${money.format(discount)}`;
  document.querySelector("#tax").textContent = money.format(tax);
  document.querySelector("#total").textContent = money.format(subtotal - discount + tax);
}

function changeQuantity(id, change) {
  const quantity = (cart.get(id) || 0) + change;
  if (quantity <= 0) cart.delete(id);
  else cart.set(id, quantity);
  saveCart();
  renderCart();
}

document.querySelector("#menu-search").addEventListener("input", renderMenu);
document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    document.querySelector("#menu-search").focus();
  }
  if (event.key === "Escape" && document.activeElement === document.querySelector("#menu-search")) {
    document.querySelector("#menu-search").value = "";
    renderMenu();
    document.activeElement.blur();
  }
});
document.querySelector(".category-list").addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  document.querySelectorAll(".category-chip").forEach((chip) => chip.classList.toggle("selected", chip === button));
  renderMenu();
});
foodGrid.addEventListener("click", (event) => {
  const favoriteButton = event.target.closest("[data-favorite]");
  if (favoriteButton) {
    const id = favoriteButton.dataset.favorite;
    const item = menuItems.find((menuItem) => menuItem.id === id);
    if (favoriteItems.has(id)) favoriteItems.delete(id);
    else favoriteItems.add(id);
    const isFavorite = favoriteItems.has(id);
    favoriteButton.classList.toggle("is-favorite", isFavorite);
    favoriteButton.setAttribute("aria-pressed", String(isFavorite));
    favoriteButton.setAttribute("aria-label", `${isFavorite ? "Remove" : "Add"} ${item.name} ${isFavorite ? "from" : "to"} favorites`);
    showToast(isFavorite ? `${item.name} saved to your favorites.` : `${item.name} removed from your favorites.`);
    return;
  }
  const button = event.target.closest("[data-add]");
  if (!button) return;
  const item = menuItems.find((menuItem) => menuItem.id === button.dataset.add);
  changeQuantity(item.id, 1);
  button.classList.add("added");
  button.textContent = "✓";
  window.setTimeout(() => {
    button.classList.remove("added");
    button.textContent = "+";
  }, 650);
  showToast(`${item.name} added to your bag.`);
});
foodGrid.addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch") return;
  const card = event.target.closest(".food-card");
  if (!card) return;
  const bounds = card.getBoundingClientRect();
  const x = event.clientX - bounds.left;
  const y = event.clientY - bounds.top;
  card.style.setProperty("--pointer-x", `${x}px`);
  card.style.setProperty("--pointer-y", `${y}px`);
  card.style.setProperty("--tilt-y", `${((x / bounds.width) - 0.5) * 3}deg`);
  card.style.setProperty("--tilt-x", `${(0.5 - (y / bounds.height)) * 3}deg`);
});
foodGrid.addEventListener("pointerout", (event) => {
  const card = event.target.closest(".food-card");
  if (!card || card.contains(event.relatedTarget)) return;
  card.style.removeProperty("--tilt-x");
  card.style.removeProperty("--tilt-y");
});
cartLines.addEventListener("click", (event) => {
  const button = event.target.closest("[data-quantity]");
  if (button) changeQuantity(button.dataset.quantity, Number(button.dataset.change));
});

document.querySelector("#promo-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const code = document.querySelector("#promo-code").value.trim().toUpperCase();
  const feedback = document.querySelector("#promo-feedback");
  if (!code) {
    activePromo = "";
    feedback.textContent = "Enter a code to apply a discount.";
    feedback.className = "promo-feedback error";
  } else if (validPromos[code]) {
    activePromo = code;
    feedback.textContent = `${Math.round(validPromos[code] * 100)}% off applied with ${code}!`;
    feedback.className = "promo-feedback success";
    showToast("Nice! Your student discount is applied.");
  } else {
    activePromo = "";
    feedback.textContent = "That code didn't work. Try CAMPUS10 or FRESH15.";
    feedback.className = "promo-feedback error";
  }
  renderBill();
});

document.querySelector("#checkout-button").addEventListener("click", () => {
  if (cart.size === 0) {
    showToast("Add a dish before placing your order.", "error");
    return;
  }
  const orderNumber = Math.floor(1000 + Math.random() * 9000);
  const orderedItems = [...cart.values()].reduce((sum, quantity) => sum + quantity, 0);
  cart.clear();
  activePromo = "";
  document.querySelector("#promo-code").value = "";
  document.querySelector("#promo-feedback").textContent = "Use CAMPUS10 for 10% off.";
  document.querySelector("#promo-feedback").className = "promo-feedback";
  saveCart();
  renderCart();
  showToast(`Order #${orderNumber} placed! The kitchen is preparing ${orderedItems} ${orderedItems === 1 ? "item" : "items"}.`);
});

const demos = {
  variables: () => {
    const student = "Alex";
    let meal = "noodles";
    meal = "pesto pasta";
    return `const student = "${student}"; let meal = "noodles" → "${meal}"`;
  },
  types: () => {
    const sample = ["latte", 4.5, true, ["oat milk"], { size: "large" }];
    return sample.map((value) => `${JSON.stringify(value)} → ${Array.isArray(value) ? "array" : typeof value}`).join(" · ");
  },
  operators: () => {
    const price = 8;
    const quantity = 2;
    return `$${price} × ${quantity} = $${price * quantity} · subtotal > $10? ${price * quantity > 10}`;
  },
  conditionals: () => {
    const subtotal = cartItemCount() ? [...cart.entries()].reduce((sum, [id, quantity]) => sum + menuItems.find((item) => item.id === id).price * quantity, 0) : 14;
    if (subtotal >= 12) return `if ($${subtotal.toFixed(2)} ≥ $12) → Free delivery!`;
    return `else → Add $${(12 - subtotal).toFixed(2)} more for free delivery.`;
  },
  loops: () => {
    const lunch = ["pesto pasta", "berry smoothie", "rosemary fries"];
    let receipt = "";
    for (const dish of lunch) receipt += `${dish} · `;
    return `for...of receipt: ${receipt.slice(0, -3)}`;
  },
  functions: () => {
    const studentPrice = (price) => price * 0.9;
    return `studentPrice(10) → ${money.format(studentPrice(10))} (10% off)`;
  },
  arrays: () => {
    const plantBased = menuItems.filter((item) => item.vegetarian).map((item) => item.name);
    return `${plantBased.length} vegetarian picks: ${plantBased.slice(0, 3).join(", ")}…`;
  },
  objects: () => {
    const special = { name: "Today's special", price: 8.5, available: true };
    return `${special.name}: ${money.format(special.price)} · available: ${special.available}`;
  },
  dom: (output) => {
    output.textContent = `DOM updated at ${new Date().toLocaleTimeString()}`;
    output.classList.add("dom-highlight");
    window.setTimeout(() => output.classList.remove("dom-highlight"), 700);
    return "";
  },
  events: () => {
    clickCount += 1;
    return `${clickCount} ${clickCount === 1 ? "click" : "clicks"} so far — this click ran an event listener.`;
  },
  storage: () => {
    localStorage.setItem("crumb-learning-note", "JavaScript makes this canteen interactive!");
    return `Read back: "${localStorage.getItem("crumb-learning-note")}"`;
  },
  async: async () => {
    await new Promise((resolve) => window.setTimeout(resolve, 700));
    return "Promise resolved! The kitchen says your order is being prepared.";
  }
};

document.querySelector(".concept-grid").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-demo]");
  if (!button) return;
  const concept = button.dataset.demo;
  const output = document.querySelector(`#demo-${concept}`);
  button.disabled = true;
  try {
    const result = await demos[concept](output);
    if (result) output.textContent = result;
  } catch (error) {
    output.textContent = "This demo couldn't run in the current browser.";
    showToast("The demo couldn't complete. Check browser storage permissions.", "error");
  } finally {
    button.disabled = false;
  }
});

document.querySelectorAll(".hero-copy, .hero-art, .section-heading, .menu-toolbar, .order-card, .playground-heading, .concept-card, .site-footer").forEach((element, index) => {
  element.classList.add("reveal-on-scroll");
  element.style.setProperty("--reveal-delay", `${Math.min(index % 4, 3) * 70}ms`);
});
renderMenu();
renderCart();
observeReveal();