
const SUPABASE_URL = "https://vsaakjlblpyewjohravi.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_HQULCRRENKLYll-lslrR-Q_I3qa_NMg";

let products = [];
let cart = JSON.parse(localStorage.getItem("offspcript-cart") || "[]");
let activeFilter = "all";

let currentProduct = null;
let currentImageIndex = 0;
let selectedSize = "";
let selectedColor = "";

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

function createDetailsWindow() {
  if ($("productDetails")) return;

  const modal = document.createElement("section");
  modal.id = "productDetails";
  modal.className = "product-details";
  modal.setAttribute("aria-label", "Product details");

  modal.innerHTML = `
    <div class="details-panel">
      <button class="details-close" id="closeDetails" aria-label="Close">✕</button>

      <div class="details-gallery">
        <div class="details-main-image" id="detailsMainImage"></div>
        <button class="gallery-arrow gallery-prev" id="galleryPrev" aria-label="Previous image">‹</button>
        <button class="gallery-arrow gallery-next" id="galleryNext" aria-label="Next image">›</button>
        <div class="gallery-thumbnails" id="galleryThumbnails"></div>
      </div>

      <div class="details-info">
        <p class="eyebrow">OFFSPCRIPT / PRODUCT</p>
        <h2 id="detailsName"></h2>
        <p class="details-price" id="detailsPrice"></p>
        <p class="details-description" id="detailsDescription"></p>

        <div class="details-option">
          <label for="detailsSize">SELECT SIZE</label>
          <select id="detailsSize"></select>
        </div>

        <div class="details-option" id="detailsColorWrap">
          <label>SELECT COLOR</label>
          <div class="details-colors" id="detailsColors"></div>
        </div>

        <p class="details-status" id="detailsStatus"></p>
        <button class="button button-dark details-add" id="detailsAdd">ADD TO BAG</button>
        <p class="details-note">Everyday uniform. Different frequency.</p>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  $("closeDetails").onclick = closeDetails;

  $("galleryPrev").onclick = () => changeGalleryImage(-1);
  $("galleryNext").onclick = () => changeGalleryImage(1);

  $("detailsSize").onchange = event => {
    selectedSize = event.target.value;
    updateDetailsAvailability();
  };

  $("detailsAdd").onclick = () => {
    if (!currentProduct) return;
    add(currentProduct.id, selectedSize, selectedColor);
  };

  modal.addEventListener("click", event => {
    if (event.target === modal) closeDetails();
  });
}

function openDetails(product) {
  createDetailsWindow();

  currentProduct = product;
  currentImageIndex = 0;
  selectedSize = "";
  selectedColor = "";

  $("detailsName").textContent = product.name;
  $("detailsPrice").textContent = money(product.price);
  $("detailsDescription").textContent = product.description || "";

  renderDetailsGallery();
  renderDetailsOptions();

  $("productDetails").classList.add("show");
  document.body.classList.add("details-open");
}

function closeDetails() {
  $("productDetails")?.classList.remove("show");
  document.body.classList.remove("details-open");
  currentProduct = null;
}

function renderDetailsGallery() {
  if (!currentProduct) return;

  const images = currentProduct.images.length
    ? currentProduct.images
    : [];

  const main = $("detailsMainImage");
  const thumbs = $("galleryThumbnails");

  main.innerHTML = "";
  thumbs.innerHTML = "";

  if (!images.length) {
    main.innerHTML = '<div class="placeholder-art">OFF<br>SPC<br>RIPT</div>';
  } else {
    const img = document.createElement("img");
    img.src = images[currentImageIndex];
    img.alt = currentProduct.name;
    img.onerror = () => {
      main.innerHTML = '<div class="placeholder-art">OFF<br>SPC<br>RIPT</div>';
    };
    main.appendChild(img);

    images.forEach((url, index) => {
      const thumb = document.createElement("button");
      thumb.className = "gallery-thumb";
      if (index === currentImageIndex) thumb.classList.add("active");

      const thumbImg = document.createElement("img");
      thumbImg.src = url;
      thumbImg.alt = `${currentProduct.name} image ${index + 1}`;

      thumb.appendChild(thumbImg);
      thumb.onclick = () => {
        currentImageIndex = index;
        renderDetailsGallery();
      };

      thumbs.appendChild(thumb);
    });
  }

  const hasMultipleImages = images.length > 1;
  $("galleryPrev").style.display = hasMultipleImages ? "flex" : "none";
  $("galleryNext").style.display = hasMultipleImages ? "flex" : "none";
}

function changeGalleryImage(direction) {
  if (!currentProduct || !currentProduct.images.length) return;

  const total = currentProduct.images.length;
  currentImageIndex = (currentImageIndex + direction + total) % total;

  renderDetailsGallery();
}

function renderDetailsOptions() {
  if (!currentProduct) return;

  const sizeSelect = $("detailsSize");
  sizeSelect.innerHTML = "";

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "CHOOSE YOUR SIZE";
  placeholder.disabled = true;
  placeholder.selected = true;
  sizeSelect.appendChild(placeholder);

  const sizes = currentProduct.sizes.length
    ? currentProduct.sizes
    : ["One Size"];

  sizes.forEach(size => {
    const status = getSizeStatus(currentProduct, size);
    const option = document.createElement("option");

    option.value = size;
    option.textContent = status === "AVAILABLE"
      ? size
      : `${size} — ${status}`;

    option.disabled = status !== "AVAILABLE";
    sizeSelect.appendChild(option);
  });

  const colorWrap = $("detailsColorWrap");
  const colorList = $("detailsColors");

  colorList.innerHTML = "";

  if (currentProduct.colors.length) {
    colorWrap.style.display = "block";

    currentProduct.colors.forEach((color, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "color-choice";
      button.textContent = color;

      if (index === 0) {
        selectedColor = color;
        button.classList.add("active");
      }

      button.onclick = () => {
        selectedColor = color;
        colorList.querySelectorAll(".color-choice").forEach(item => {
          item.classList.remove("active");
        });
        button.classList.add("active");
      };

      colorList.appendChild(button);
    });
  } else {
    colorWrap.style.display = "none";
  }

  updateDetailsAvailability();
}

function updateDetailsAvailability() {
  if (!currentProduct) return;

  const status = getStatus(currentProduct.status);
  const button = $("detailsAdd");
  const message = $("detailsStatus");

  if (status !== "AVAILABLE") {
    button.disabled = true;
    button.textContent = status;
    message.textContent = status;
    return;
  }

  if (!selectedSize) {
    button.disabled = true;
    button.textContent = "SELECT A SIZE";
    message.textContent = "Choose an available size to continue.";
    return;
  }

  if (getSizeStatus(currentProduct, selectedSize) !== "AVAILABLE") {
    button.disabled = true;
    button.textContent = "UNAVAILABLE";
    message.textContent = "This size is unavailable.";
    return;
  }

  button.disabled = false;
  button.textContent = "ADD TO BAG";
  message.textContent = "Available";
}

/* LOAD PRODUCTS */

async function loadProducts() {
  const list = $("products");
  if (!list) return;

  list.innerHTML = '<p class="muted">Loading products...</p>';

  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/products?select=id,name,category,description,price,image_url,image_urls,sizes,colors,status,size_status,created_at&order=created_at.desc`,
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
      const images = Array.isArray(p.image_urls)
        ? p.image_urls.filter(Boolean)
        : [];

      if (!images.length && p.image_url) {
        images.push(p.image_url);
      }

      return {
        id: String(p.id),
        name: p.name || "",
        category: p.category || "tshirt",
        price: Number(p.price || 0),
        description: p.description || "",
        image: images[0] || "",
        images,
        colors: Array.isArray(p.colors) ? p.colors : [],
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

/* SHOP CARDS */

function renderProducts() {
  const list = $("products");
  if (!list) return;

  list.innerHTML = "";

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
    card.setAttribute("aria-label", `View ${p.name}`);

    const imageArea = document.createElement("div");
    imageArea.className = "product-image";

    if (p.image) {
      const img = document.createElement("img");
      img.src = p.image;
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

    const status = getStatus(p.status);

    const tag = document.createElement("span");
    tag.className = "product-tag";
    tag.textContent = status;
    imageArea.appendChild(tag);

    const info = document.createElement("div");
    info.className = "product-info";

    const details = document.createElement("div");

    const name = document.createElement("div");
    name.className = "product-name";
    name.textContent = p.name;

    const meta = document.createElement("div");
    meta.className = "product-meta";
    meta.textContent = p.colors.length
      ? "Available colors: " + p.colors.join(", ")
      : "VIEW PRODUCT DETAILS";

    const price = document.createElement("div");
    price.className = "product-price";
    price.textContent = money(p.price);

    details.append(name, meta, price);

    const view = document.createElement("span");
    view.className = "view-product";
    view.textContent = "VIEW ↗";

    info.append(details, view);
    card.append(imageArea, info);

    card.onclick = () => openDetails(p);
    card.onkeydown = event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openDetails(p);
      }
    };

    list.appendChild(card);
  });
}

/* ADD TO BAG */

function add(id, selectedSize, selectedColor = "") {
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

  const existing = cart.find(x =>
    String(x.id) === String(id) &&
    x.size === selectedSize &&
    (x.color || "") === selectedColor
  );

  if (existing) {
    existing.qty++;
  } else {
    cart.push({
      id: p.id,
      name: p.name,
      price: p.price,
      size: selectedSize,
      color: selectedColor,
      qty: 1
    });
  }

  save();
  closeDetails();
  openCart();
}

/* SHOPPING BAG */

function renderCart() {
  const wrap = $("cartItems");
  const subtotal = $("subtotal");
  const count = $("drawerCount");

  if (!wrap) return;

  wrap.innerHTML = "";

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
    size.textContent =
      `Size: ${x.size}` +
      (x.color ? ` · Color: ${x.color}` : "") +
      ` · ${money(x.price)}`;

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
      const response = await fetch(
        `${SUPABASE_URL}/rest/v1/orders`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: SUPABASE_PUBLISHABLE_KEY,
            Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
            Prefer: "return=minimal"
          },
          body: JSON.stringify(orderData)
        }
      );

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

/* KEYBOARD */

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeDetails();
    closeAll();
  }
});

renderCart();
loadProducts();
