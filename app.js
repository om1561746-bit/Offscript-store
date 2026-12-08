
const SUPABASE_URL = "https://vsaakjlblpyewjohravi.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_HQULCRRENKLYll-lslrR-Q_I3qa_NMg";

let products = [];
let cart = JSON.parse(localStorage.getItem("offspcript-cart") || "[]");
let activeFilter = "all";
let currentProduct = null;
let currentImageIndex = 0;

const $ = id => document.getElementById(id);
const money = n => "EGP " + Number(n || 0).toLocaleString("en-EG");

function save() {
  localStorage.setItem("offspcript-cart", JSON.stringify(cart));
  renderCart();
}

function getStatus(status) {
  const value = String(status || "available").toLowerCase().replace(/[\s_-]/g, "");
  if (value === "soldout") return "SOLD OUT";
  if (value === "comingsoon") return "COMING SOON";
  return "AVAILABLE";
}

function getSizeStatus(product, size) {
  if (getStatus(product.status) !== "AVAILABLE") {
    return getStatus(product.status);
  }

  return getStatus((product.size_status || {})[size] || "available");
}

/* PRODUCT DETAILS WINDOW */

function createProductDetails() {
  if ($("productDetails")) return;

  const modal = document.createElement("div");
  modal.id = "productDetails";
  modal.className = "product-details-modal";

  modal.innerHTML = `
    <div class="product-details-content">
      <button type="button" class="details-close" id="closeProductDetails">✕</button>

      <div class="details-gallery">
        <div class="details-main-image" id="detailsMainImage"></div>
        <div class="details-gallery-controls">
          <button type="button" id="previousImage">←</button>
          <span id="imageCounter">1 / 1</span>
          <button type="button" id="nextImage">→</button>
        </div>
        <div class="details-thumbnails" id="detailsThumbnails"></div>
      </div>

      <div class="details-product-info">
        <span class="details-status" id="detailsStatus"></span>
        <h2 id="detailsName"></h2>
        <p class="details-price" id="detailsPrice"></p>
        <p class="details-description" id="detailsDescription"></p>

        <label for="detailsSize">SELECT SIZE</label>
        <select id="detailsSize">
          <option value="">SELECT SIZE</option>
        </select>

        <button type="button" id="detailsAddButton" class="details-add-button">
          ADD TO BAG +
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  $("closeProductDetails").onclick = closeProductDetails;

  modal.addEventListener("click", event => {
    if (event.target === modal) closeProductDetails();
  });

  $("previousImage").onclick = () => changeProductImage(-1);
  $("nextImage").onclick = () => changeProductImage(1);

  $("detailsAddButton").onclick = () => {
    if (!currentProduct) return;
    add(currentProduct.id, $("detailsSize").value);
  };
}

function openProductDetails(id) {
  const product = products.find(p => p.id === String(id));
  if (!product) return;

  currentProduct = product;
  currentImageIndex = 0;

  const status = getStatus(product.status);
  const images = product.images.length ? product.images : [""];

  $("detailsName").textContent = product.name;
  $("detailsPrice").textContent = money(product.price);
  $("detailsDescription").textContent = product.description || "";
  $("detailsStatus").textContent = status;

  const sizeSelect = $("detailsSize");
  sizeSelect.replaceChildren();

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "SELECT SIZE";
  placeholder.disabled = true;
  placeholder.selected = true;
  sizeSelect.appendChild(placeholder);

  const sizes = product.sizes.length ? product.sizes : ["One Size"];

  sizes.forEach(size => {
    const option = document.createElement("option");
    const sizeStatus = getSizeStatus(product, size);

    option.value = size;
    option.textContent = sizeStatus === "AVAILABLE"
      ? size
      : `${size} — ${sizeStatus}`;

    if (sizeStatus !== "AVAILABLE") option.disabled = true;
    sizeSelect.appendChild(option);
  });

  const addButton = $("detailsAddButton");
  addButton.disabled = status !== "AVAILABLE";
  addButton.textContent = status === "AVAILABLE" ? "ADD TO BAG +" : status;

  renderProductImage();

  $("productDetails").classList.add("show");
  document.body.style.overflow = "hidden";
}

function closeProductDetails() {
  $("productDetails")?.classList.remove("show");
  document.body.style.overflow = "";
  currentProduct = null;
}

function renderProductImage() {
  if (!currentProduct) return;

  const images = currentProduct.images.length
    ? currentProduct.images
    : [""];

  const image = images[currentImageIndex];
  const main = $("detailsMainImage");
  main.replaceChildren();

  if (image) {
    const img = document.createElement("img");
    img.src = image;
    img.alt = currentProduct.name;
    img.onerror = () => {
      main.innerHTML = '<div class="placeholder-art">OFF<br>SPC<br>RIPT</div>';
    };
    main.appendChild(img);
  } else {
    main.innerHTML = '<div class="placeholder-art">OFF<br>SPC<br>RIPT</div>';
  }

  $("imageCounter").textContent =
    `${currentImageIndex + 1} / ${images.length}`;

  $("previousImage").disabled = images.length <= 1;
  $("nextImage").disabled = images.length <= 1;

  const thumbnails = $("detailsThumbnails");
  thumbnails.replaceChildren();

  images.forEach((url, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = index === currentImageIndex
      ? "details-thumbnail active"
      : "details-thumbnail";

    if (url) {
      const img = document.createElement("img");
      img.src = url;
      img.alt = "Product image " + (index + 1);
      button.appendChild(img);
    } else {
      button.textContent = "OFF";
    }

    button.onclick = () => {
      currentImageIndex = index;
      renderProductImage();
    };

    thumbnails.appendChild(button);
  });
}

function changeProductImage(direction) {
  if (!currentProduct) return;

  const total = Math.max(currentProduct.images.length, 1);
  currentImageIndex = (currentImageIndex + direction + total) % total;

  renderProductImage();
}

/* LOAD PRODUCTS */

async function loadProducts() {
  const list = $("products");
  if (!list) return;

  list.innerHTML = '<p class="muted">Loading products...</p>';

  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/products?select=id,name,category,description,price,image_url,image_urls,sizes,status,size_status,created_at&order=created_at.desc`,
      {
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
        }
      }
    );

    if (!response.ok) throw new Error(await response.text());

    const data = await response.json();

    products = data.map(p => {
      const images = Array.isArray(p.image_urls) && p.image_urls.length
        ? p.image_urls
        : (p.image_url ? [p.image_url] : []);

      return {
        id: String(p.id),
        name: p.name || "",
        category: p.category || "tshirt",
        price: Number(p.price || 0),
        description: p.description || "",
        images,
        sizes: Array.isArray(p.sizes) ? p.sizes : [],
        size_status: p.size_status || {},
        status: p.status || "available"
      };
    });

    renderProducts();
  } catch (error) {
    console.error("Products loading error:", error);
    list.textContent = "Could not load products. Please refresh the page.";
  }
}

/* PRODUCT CARDS */

function renderProducts() {
  const list = $("products");
  if (!list) return;

  list.replaceChildren();

  const visibleProducts = products.filter(p =>
    activeFilter === "all" || p.category === activeFilter
  );

  if (!visibleProducts.length) {
    list.innerHTML = '<p class="muted">No products available.</p>';
    return;
  }

  visibleProducts.forEach(p => {
    const card = document.createElement("article");
    card.className = "product-card";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", "View " + p.name);

    const imageArea = document.createElement("div");
    imageArea.className = "product-image";

    const image = p.images[0];

    if (image) {
      const img = document.createElement("img");
      img.src = image;
      img.alt = p.name;
      img.loading = "lazy";
      img.onerror = () => {
        img.remove();
        imageArea.insertAdjacentHTML(
          "afterbegin",
          '<div class="placeholder-art">OFF<br>SPC<br>RIPT</div>'
        );
      };
      imageArea.appendChild(img);
    } else {
      imageArea.innerHTML =
        '<div class="placeholder-art">OFF<br>SPC<br>RIPT</div>';
    }

    const tag = document.createElement("span");
    tag.className = "product-tag";
    tag.textContent = getStatus(p.status);
    imageArea.appendChild(tag);

    const info = document.createElement("div");
    info.className = "product-info";

    const name = document.createElement("div");
    name.className = "product-name";
    name.textContent = p.name;

    const description = document.createElement("div");
    description.className = "product-meta";
    description.textContent = p.description;

    const price = document.createElement("div");
    price.className = "product-price";
    price.textContent = money(p.price);

    const view = document.createElement("div");
    view.className = "product-view-label";
    view.textContent = "VIEW PRODUCT →";

    info.append(name, description, price, view);
    card.append(imageArea, info);

    card.onclick = () => openProductDetails(p.id);

    card.onkeydown = event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openProductDetails(p.id);
      }
    };

    list.appendChild(card);
  });
}

/* ADD TO BAG */

function add(id, selectedSize) {
  const p = products.find(x => x.id === String(id));
  if (!p || getStatus(p.status) !== "AVAILABLE") return;

  if (!selectedSize) {
    alert("Please select a size first.");
    return;
  }

  if (getSizeStatus(p, selectedSize) !== "AVAILABLE") {
    alert("This size is sold out or unavailable.");
    return;
  }

  const existing = cart.find(
    x => String(x.id) === String(id) && x.size === selectedSize
  );

  if (existing) {
    existing.qty++;
  } else {
    cart.push({
      id: p.id,
      name: p.name,
      price: p.price,
      size: selectedSize,
      qty: 1
    });
  }

  save();
  closeProductDetails();
  openCart();
}

/* CART */

function renderCart() {
  const wrap = $("cartItems");
  const subtotal = $("subtotal");
  const count = $("drawerCount");

  if (!wrap) return;

  wrap.replaceChildren();

  if (!cart.length) {
    wrap.innerHTML = '<p class="muted">Your bag is empty.</p>';
  }

  cart.forEach((x, i) => {
    const row = document.createElement("div");
    row.className = "cart-row";

    const details = document.createElement("div");

    const name = document.createElement("strong");
    name.textContent = x.name;

    const size = document.createElement("small");
    size.textContent = `Size: ${x.size} · ${money(x.price)}`;

    const lineTotal = document.createElement("small");
    lineTotal.textContent = money(x.price * x.qty);

    details.append(name, size, lineTotal);

    const qty = document.createElement("div");
    qty.className = "qty";

    const decrease = document.createElement("button");
    decrease.textContent = "−";
    decrease.setAttribute("aria-label", "Decrease");

    const number = document.createElement("span");
    number.textContent = x.qty;

    const increase = document.createElement("button");
    increase.textContent = "+";
    increase.setAttribute("aria-label", "Increase");

    decrease.onclick = () => {
      x.qty--;
      if (x.qty <= 0) cart.splice(i, 1);
      save();
    };

    increase.onclick = () => {
      x.qty++;
      save();
    };

    qty.append(decrease, number, increase);
    row.append(details, qty);
    wrap.appendChild(row);
  });

  const total = cart.reduce((s, x) => s + x.price * x.qty, 0);
  const totalCount = cart.reduce((s, x) => s + x.qty, 0);

  if (subtotal) subtotal.textContent = money(total);
  if (count) count.textContent = `(${totalCount})`;
}

/* CART OPEN / CLOSE */

function openCart() {
  $("overlay")?.classList.add("show");
  $("cartDrawer")?.classList.add("show");
}

function closeAll() {
  $("overlay")?.classList.remove("show");
  $("cartDrawer")?.classList.remove("show");
  $("checkoutModal")?.classList.remove("show");
}

if ($("openCart")) $("openCart").onclick = openCart;
if ($("closeCart")) $("closeCart").onclick = closeAll;
if ($("overlay")) $("overlay").onclick = closeAll;

if ($("checkoutButton")) {
  $("checkoutButton").onclick = () => {
    if (!cart.length) return;
    closeAll();
    $("checkoutModal")?.classList.add("show");
  };
}

if ($("closeCheckout")) {
  $("closeCheckout").onclick = () =>
    $("checkoutModal")?.classList.remove("show");
}

/* FILTERS */

document.querySelectorAll(".filter").forEach(button => {
  button.onclick = () => {
    document.querySelectorAll(".filter").forEach(x =>
      x.classList.remove("active")
    );

    button.classList.add("active");
    activeFilter = button.dataset.filter || "all";
    renderProducts();
  };
});

/* CHECKOUT */

if ($("checkoutForm")) {
  $("checkoutForm").onsubmit = async event => {
    event.preventDefault();
    if (!cart.length) return;

    const form = event.target;
    const data = Object.fromEntries(new FormData(form).entries());

    const total = cart.reduce((s, x) => s + x.price * x.qty, 0);
    const reference = "OFF-" + Date.now().toString().slice(-7);

    const orderData = {
      order_reference: reference,
      customer_name: data.name,
      phone: data.phone,
      email: data.email || null,
      address: data.address,
      items: cart,
      total,
      payment_method: "Cash on Delivery",
      status: "Pending",
      notes: data.notes || null
    };

    const msg = $("formMessage");
    if (msg) {
      msg.className = "form-message";
      msg.textContent = "Saving your order...";
    }

    try {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
          Prefer: "return=minimal"
        },
        body: JSON.stringify(orderData)
      });

      if (!response.ok) throw new Error(await response.text());

      if (msg) {
        msg.className = "form-message success";
        msg.textContent =
          "Order saved successfully! Your order reference is " + reference;
      }

      cart = [];
      save();
      form.reset();

    } catch (error) {
      console.error("Order error:", error);

      if (msg) {
        msg.className = "form-message error";
        msg.textContent = "Could not save your order. Please try again.";
      }
    }
  };
}

/* ORDER TRACKING */

const trackButton = $("trackButton");

if (trackButton) {
  trackButton.addEventListener("click", async () => {
    const customerName = $("trackName")?.value.trim();
    const email = $("trackEmail")?.value.trim();
    const result = $("trackResult");

    if (!customerName || !email) {
      if (result) {
        result.textContent = "Please enter your name and email address.";
      }
      return;
    }

    if (result) result.textContent = "Checking order...";

    try {
      const response = await fetch(
        `${SUPABASE_URL}/functions/v1/track-order`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: SUPABASE_PUBLISHABLE_KEY,
            Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
          },
          body: JSON.stringify({
            customer_name: customerName,
            email: email
          })
        }
      );

      const data = await response.json();

      if (!response.ok || data.error) {
        if (result) result.textContent = data.error || "Could not find order.";
        return;
      }

      if (result) {
        result.textContent = `Order Status: ${data.status}`;
      }

    } catch (error) {
      console.error("Tracking error:", error);

      if (result) {
        result.textContent = "Could not check your order. Please try again.";
      }
    }
  });
}

/* START */

createProductDetails();
renderCart();
loadProducts();
