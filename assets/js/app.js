(function () {
  const KEYS = {
    products: "mazal_products",
    users: "mazal_users",
    currentUserId: "mazal_current_user_id",
    cart: "mazal_cart",
    orders: "mazal_orders",
    messages: "mazal_messages",
    productViews: "mazal_product_views",
    adminAuth: "mazal_admin_auth",
    checkoutDraft: "mazal_checkout_draft"
  };

  function readJSON(key, fallback) {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch (err) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function money(value) {
    return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(value);
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function uid(prefix) {
    return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36).slice(-5)}`;
  }

  function setFlash(el, text, ok) {
    if (!el) return;
    el.className = `flash ${ok ? "flash-ok" : "flash-error"}`;
    el.textContent = text;
    el.classList.remove("hidden");
  }

  function hideFlash(el) {
    if (!el) return;
    el.classList.add("hidden");
  }

  function repairMojibakeString(str) {
    if (typeof str !== "string") return str;
    const pairs = [
      ["Ã©", "é"],
      ["Ã¨", "è"],
      ["Ãª", "ê"],
      ["Ã ", "à"],
      ["Ã§", "ç"],
      ["Ã¹", "ù"],
      ["Ã»", "û"],
      ["Ã®", "î"],
      ["Ã´", "ô"],
      ["Ã‰", "É"],
      ["â˜…", "★"],
      ["â˜†", "☆"]
    ];
    let out = str;
    pairs.forEach(([bad, good]) => {
      out = out.split(bad).join(good);
    });
    return out;
  }

  function repairMojibakeDeep(value) {
    if (typeof value === "string") return repairMojibakeString(value);
    if (Array.isArray(value)) return value.map(repairMojibakeDeep);
    if (value && typeof value === "object") {
      const next = {};
      Object.keys(value).forEach((k) => {
        next[k] = repairMojibakeDeep(value[k]);
      });
      return next;
    }
    return value;
  }

  function seed() {
    if (!localStorage.getItem(KEYS.products)) {
      writeJSON(KEYS.products, window.MazalData.productSeed);
    } else {
      writeJSON(KEYS.products, repairMojibakeDeep(readJSON(KEYS.products, [])));
    }
    if (!localStorage.getItem(KEYS.users)) writeJSON(KEYS.users, []);
    else writeJSON(KEYS.users, repairMojibakeDeep(readJSON(KEYS.users, [])));
    if (!localStorage.getItem(KEYS.cart)) writeJSON(KEYS.cart, []);
    else writeJSON(KEYS.cart, repairMojibakeDeep(readJSON(KEYS.cart, [])));
    if (!localStorage.getItem(KEYS.orders)) writeJSON(KEYS.orders, []);
    else writeJSON(KEYS.orders, repairMojibakeDeep(readJSON(KEYS.orders, [])));
    if (!localStorage.getItem(KEYS.messages)) writeJSON(KEYS.messages, []);
    else writeJSON(KEYS.messages, repairMojibakeDeep(readJSON(KEYS.messages, [])));
    if (!localStorage.getItem(KEYS.productViews)) writeJSON(KEYS.productViews, {});
  }

  function getProducts() {
    return readJSON(KEYS.products, []);
  }

  function setProducts(list) {
    writeJSON(KEYS.products, list);
  }

  function getUsers() {
    return readJSON(KEYS.users, []);
  }

  function setUsers(list) {
    writeJSON(KEYS.users, list);
  }

  function getCurrentUser() {
    const id = localStorage.getItem(KEYS.currentUserId);
    if (!id) return null;
    return getUsers().find((u) => u.id === id) || null;
  }

  function getCart() {
    return readJSON(KEYS.cart, []);
  }

  function setCart(items) {
    writeJSON(KEYS.cart, items);
    updateHeader();
  }

  function cartCount() {
    return getCart().reduce((sum, item) => sum + item.qty, 0);
  }

  function getOrders() {
    return readJSON(KEYS.orders, []);
  }

  function setOrders(list) {
    writeJSON(KEYS.orders, list);
  }

  function getMessages() {
    return readJSON(KEYS.messages, []);
  }

  function setMessages(list) {
    writeJSON(KEYS.messages, list);
  }

  function getViews() {
    return readJSON(KEYS.productViews, {});
  }

  function setViews(map) {
    writeJSON(KEYS.productViews, map);
  }

  function statusClass(status) {
    const s = String(status || "").toLowerCase();
    if (s.includes("attente")) return "status-pending";
    if (s.includes("pay")) return "status-paid";
    if (s.includes("exp")) return "status-expedie";
    if (s.includes("liv")) return "status-livre";
    return "status-pending";
  }

  function computeCartDetailed() {
    const products = getProducts();
    const items = getCart().map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      const lineTotal = product.price * item.qty;
      return { ...item, product, lineTotal };
    });
    return items.filter(Boolean);
  }

  function addToCart(productId, size, color, qty) {
    const cart = getCart();
    const index = cart.findIndex(
      (x) => x.productId === productId && x.size === size && x.color === color
    );
    if (index >= 0) cart[index].qty += qty;
    else cart.push({ productId, size, color, qty });
    setCart(cart);
  }

  function updateHeader() {
    const badge = document.getElementById("cartCount");
    if (badge) badge.textContent = String(cartCount());
    const userArea = document.getElementById("headerUserArea");
    if (!userArea) return;
    const user = getCurrentUser();
    if (user) {
      userArea.innerHTML = `
        <a href="account.html" class="btn btn-outline btn-small">Mon compte</a>
        <button class="btn btn-small btn-outline" id="logoutBtn">Déconnexion</button>
      `;
      const logoutBtn = document.getElementById("logoutBtn");
      if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
          localStorage.removeItem(KEYS.currentUserId);
          window.location.reload();
        });
      }
    } else {
      userArea.innerHTML = `
        <a href="login.html" class="btn btn-outline btn-small">Connexion</a>
        <a href="register.html" class="btn btn-primary btn-small">Inscription</a>
      `;
    }
  }

  function commonInit() {
    seed();
    updateHeader();
    const path = window.location.pathname;
    document.querySelectorAll(".main-nav a").forEach((a) => {
      const href = a.getAttribute("href");
      if (href && path.endsWith(href)) a.classList.add("active");
    });
  }

  function homeInit() {
    const featuredWrap = document.getElementById("featuredProducts");
    const reviewsWrap = document.getElementById("reviewsWrap");
    if (featuredWrap) {
      const html = getProducts()
        .slice(0, 3)
        .map(
          (p) => `
          <article class="card product-card">
            <img src="${p.image}" alt="${p.name}">
            <div class="card-body">
              <h3>${p.name}</h3>
              <p class="muted">${p.description}</p>
              <p class="price">${money(p.price)}</p>
              <a href="product.html?id=${p.id}" class="btn btn-primary">Voir le produit</a>
            </div>
          </article>
        `
        )
        .join("");
      featuredWrap.innerHTML = html;
    }

    if (reviewsWrap) {
      reviewsWrap.innerHTML = window.MazalData.reviews
        .map(
          (r) => `
          <li class="review">
            <div class="rating">${"★".repeat(r.note)}${"☆".repeat(5 - r.note)}</div>
            <p>"${r.text}"</p>
            <strong>${r.name}</strong>
          </li>
        `
        )
        .join("");
    }
  }

  function catalogInit() {
    const products = getProducts();
    const grid = document.getElementById("catalogGrid");
    const search = document.getElementById("catalogSearch");
    const category = document.getElementById("catalogCategory");
    if (!grid) return;

    function render() {
      const q = (search?.value || "").toLowerCase().trim();
      const cat = category?.value || "all";
      const filtered = products.filter((p) => {
        const bySearch =
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q);
        const byCategory = cat === "all" || p.category === cat;
        return bySearch && byCategory;
      });
      grid.innerHTML = filtered
        .map(
          (p) => `
        <article class="card product-card">
          <img src="${p.image}" alt="${p.name}">
          <div class="card-body">
            <h3>${p.name}</h3>
            <p class="muted">${p.category}</p>
            <p class="price">${money(p.price)}</p>
            <a href="product.html?id=${p.id}" class="btn btn-primary">Voir</a>
          </div>
        </article>
      `
        )
        .join("");
    }

    search?.addEventListener("input", render);
    category?.addEventListener("change", render);
    render();
  }

  function productInit() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    const product = getProducts().find((p) => p.id === id);
    const box = document.getElementById("productView");
    if (!box) return;
    if (!product) {
      box.innerHTML = "<p>Produit introuvable.</p>";
      return;
    }
    const views = getViews();
    views[id] = (views[id] || 0) + 1;
    setViews(views);

    box.innerHTML = `
      <div class="card">
        <img src="${product.image}" alt="${product.name}">
      </div>
      <div class="card card-body">
        <h1>${product.name}</h1>
        <p class="muted">${product.description}</p>
        <p class="price">${money(product.price)}</p>
        <div class="field">
          <label for="size">Taille</label>
          <select id="size">${product.sizes
            .map((s) => `<option value="${s}">${s}</option>`)
            .join("")}</select>
        </div>
        <div class="field">
          <label for="color">Couleur</label>
          <select id="color">${product.colors
            .map((c) => `<option value="${c}">${c}</option>`)
            .join("")}</select>
        </div>
        <div style="display:flex;gap:.6rem;flex-wrap:wrap;margin-top:.8rem;">
          <button id="addToCartBtn" class="btn btn-outline">Ajouter au panier</button>
          <button id="buyNowBtn" class="btn btn-primary">Acheter maintenant</button>
        </div>
        <p id="productMsg" class="muted"></p>
      </div>
    `;

    const addBtn = document.getElementById("addToCartBtn");
    const buyBtn = document.getElementById("buyNowBtn");
    const msg = document.getElementById("productMsg");
    addBtn?.addEventListener("click", () => {
      const size = document.getElementById("size").value;
      const color = document.getElementById("color").value;
      addToCart(product.id, size, color, 1);
      if (msg) msg.textContent = "Produit ajouté au panier.";
    });
    buyBtn?.addEventListener("click", () => {
      const size = document.getElementById("size").value;
      const color = document.getElementById("color").value;
      setCart([{ productId: product.id, size, color, qty: 1 }]);
      window.location.href = "checkout.html";
    });
  }

  function cartInit() {
    const wrap = document.getElementById("cartWrap");
    const summary = document.getElementById("cartSummary");
    if (!wrap || !summary) return;

    function render() {
      const items = computeCartDetailed();
      if (!items.length) {
        wrap.innerHTML = `<p class="muted">Votre panier est vide.</p>`;
        summary.innerHTML = `<p>Total: <strong>${money(0)}</strong></p>`;
        return;
      }
      wrap.innerHTML = items
        .map(
          (item) => `
          <article class="cart-row">
            <img src="${item.product.image}" alt="${item.product.name}">
            <div>
              <h3>${item.product.name}</h3>
              <p class="muted">Taille ${item.size} - ${item.color}</p>
              <p>${money(item.lineTotal)}</p>
            </div>
            <div>
              <input class="input" type="number" min="1" value="${item.qty}" data-action="qty" data-key="${item.productId}|${item.size}|${item.color}">
              <button class="btn btn-danger btn-small" data-action="remove" data-key="${item.productId}|${item.size}|${item.color}" style="margin-top:.5rem;">Supprimer</button>
            </div>
          </article>
        `
        )
        .join("");
      const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
      summary.innerHTML = `
        <p>Sous-total: <strong>${money(subtotal)}</strong></p>
        <a class="btn btn-primary" href="checkout.html">Passer au checkout</a>
      `;
    }

    wrap.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action='remove']");
      if (!btn) return;
      const key = btn.dataset.key || "";
      const [productId, size, color] = key.split("|");
      const cart = getCart().filter(
        (i) => !(i.productId === productId && i.size === size && i.color === color)
      );
      setCart(cart);
      render();
    });

    wrap.addEventListener("change", (e) => {
      const input = e.target.closest("input[data-action='qty']");
      if (!input) return;
      const quantity = Math.max(1, Number(input.value) || 1);
      const [productId, size, color] = (input.dataset.key || "").split("|");
      const cart = getCart().map((i) => {
        if (i.productId === productId && i.size === size && i.color === color) {
          return { ...i, qty: quantity };
        }
        return i;
      });
      setCart(cart);
      render();
    });

    render();
  }

  function checkoutInit() {
    const form = document.getElementById("checkoutForm");
    const recap = document.getElementById("checkoutRecap");
    const flash = document.getElementById("checkoutFlash");
    if (!form || !recap) return;

    const user = getCurrentUser();
    if (user) {
      form.firstName.value = user.firstName || "";
      form.lastName.value = user.lastName || "";
      form.email.value = user.email || "";
      form.phone.value = user.phone || "";
      form.address.value = user.address || "";
    }

    const items = computeCartDetailed();
    if (!items.length) {
      recap.innerHTML = `<p class="muted">Votre panier est vide.</p>`;
      form.querySelector("button[type='submit']").disabled = true;
      return;
    }

    function renderRecap() {
      const shipping = window.MazalData.shippingMethods.find(
        (s) => s.id === form.shipping.value
      );
      const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
      const shippingPrice = shipping ? shipping.price : 0;
      const total = subtotal + shippingPrice;
      recap.innerHTML = `
        <ul class="list-clean">
          ${items
            .map(
              (i) =>
                `<li>${i.product.name} x ${i.qty} <strong style="float:right">${money(i.lineTotal)}</strong></li>`
            )
            .join("")}
        </ul>
        <hr>
        <p>Livraison: <strong>${money(shippingPrice)}</strong></p>
        <p>Total: <strong>${money(total)}</strong></p>
      `;
      return { shipping, subtotal, shippingPrice, total };
    }

    form.shipping.innerHTML = window.MazalData.shippingMethods
      .map((s) => `<option value="${s.id}">${s.label} (${money(s.price)})</option>`)
      .join("");

    form.shipping.addEventListener("change", renderRecap);
    renderRecap();

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      hideFlash(flash);

      const fields = ["firstName", "lastName", "email", "phone", "address"];
      const values = Object.fromEntries(fields.map((f) => [f, form[f].value.trim()]));
      if (Object.values(values).some((v) => !v)) {
        setFlash(flash, "Tous les champs sont obligatoires.", false);
        return;
      }
      if (!/^\S+@\S+\.\S+$/.test(values.email)) {
        setFlash(flash, "Email invalide.", false);
        return;
      }
      const calc = renderRecap();
      writeJSON(KEYS.checkoutDraft, {
        id: uid("checkout"),
        userId: user ? user.id : null,
        items,
        shippingMethod: calc.shipping,
        subtotal: calc.subtotal,
        shippingPrice: calc.shippingPrice,
        total: calc.total,
        customer: values,
        createdAt: nowIso()
      });
      window.location.href = "payment.html";
    });
  }

  function paymentInit() {
    const box = document.getElementById("paymentBox");
    const payBtn = document.getElementById("simulatePayBtn");
    const flash = document.getElementById("paymentFlash");
    const draft = readJSON(KEYS.checkoutDraft, null);
    if (!box || !payBtn) return;
    if (!draft) {
      box.innerHTML = "<p>Aucune commande en attente.</p>";
      payBtn.classList.add("hidden");
      return;
    }
    box.innerHTML = `
      <p>Montant à payer: <strong>${money(draft.total)}</strong></p>
      <p class="muted">Simulation Stripe Test: 4242 4242 4242 4242</p>
      <ul class="list-clean">
        ${draft.items
          .map((i) => `<li>${i.product.name} x ${i.qty} - ${money(i.lineTotal)}</li>`)
          .join("")}
      </ul>
    `;

    payBtn.addEventListener("click", () => {
      const orders = getOrders();
      const order = {
        id: uid("order"),
        userId: draft.userId,
        items: draft.items.map((i) => ({
          productId: i.productId,
          name: i.product.name,
          qty: i.qty,
          size: i.size,
          color: i.color,
          unitPrice: i.product.price
        })),
        subtotal: draft.subtotal,
        shippingPrice: draft.shippingPrice,
        total: draft.total,
        shippingMethod: draft.shippingMethod.label,
        customer: draft.customer,
        paymentStatus: "payé",
        status: "payé",
        createdAt: nowIso()
      };
      orders.unshift(order);
      setOrders(orders);
      localStorage.removeItem(KEYS.checkoutDraft);
      setCart([]);
      setFlash(flash, "Paiement simulé validé avec succès.", true);
      setTimeout(() => {
        window.location.href = "account.html?paid=1";
      }, 900);
    });
  }

  function loginInit() {
    const form = document.getElementById("loginForm");
    const flash = document.getElementById("loginFlash");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      hideFlash(flash);
      const email = form.email.value.trim().toLowerCase();
      const password = form.password.value;
      if (!email || !password) {
        setFlash(flash, "Merci de remplir email et mot de passe.", false);
        return;
      }
      const user = getUsers().find((u) => u.email.toLowerCase() === email && u.password === password);
      if (!user) {
        setFlash(flash, "Identifiants invalides.", false);
        return;
      }
      localStorage.setItem(KEYS.currentUserId, user.id);
      window.location.href = "account.html";
    });
  }

  function registerInit() {
    const form = document.getElementById("registerForm");
    const flash = document.getElementById("registerFlash");
    if (!form) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      hideFlash(flash);
      const payload = {
        firstName: form.firstName.value.trim(),
        lastName: form.lastName.value.trim(),
        email: form.email.value.trim().toLowerCase(),
        phone: form.phone.value.trim(),
        address: form.address.value.trim(),
        password: form.password.value
      };
      if (Object.values(payload).some((v) => !v)) {
        setFlash(flash, "Tous les champs sont requis.", false);
        return;
      }
      if (!/^\S+@\S+\.\S+$/.test(payload.email)) {
        setFlash(flash, "Email invalide.", false);
        return;
      }
      if (payload.password.length < 6) {
        setFlash(flash, "Mot de passe: 6 caractères minimum.", false);
        return;
      }
      const users = getUsers();
      if (users.some((u) => u.email === payload.email)) {
        setFlash(flash, "Cet email existe déjà.", false);
        return;
      }
      const user = { id: uid("user"), ...payload, createdAt: nowIso() };
      users.push(user);
      setUsers(users);
      localStorage.setItem(KEYS.currentUserId, user.id);
      window.location.href = "account.html";
    });
  }

  function accountInit() {
    const user = getCurrentUser();
    const gate = document.getElementById("accountGate");
    const content = document.getElementById("accountContent");
    const infoForm = document.getElementById("accountInfoForm");
    const ordersWrap = document.getElementById("accountOrders");
    const supportForm = document.getElementById("orderSupportForm");
    const orderSelect = document.getElementById("supportOrderId");
    const msgFlash = document.getElementById("accountFlash");
    if (!gate || !content) return;

    if (!user) {
      gate.classList.remove("hidden");
      content.classList.add("hidden");
      return;
    }
    gate.classList.add("hidden");
    content.classList.remove("hidden");

    if (infoForm) {
      infoForm.firstName.value = user.firstName || "";
      infoForm.lastName.value = user.lastName || "";
      infoForm.email.value = user.email || "";
      infoForm.phone.value = user.phone || "";
      infoForm.address.value = user.address || "";
      infoForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const users = getUsers();
        const i = users.findIndex((u) => u.id === user.id);
        if (i < 0) return;
        users[i] = {
          ...users[i],
          firstName: infoForm.firstName.value.trim(),
          lastName: infoForm.lastName.value.trim(),
          email: infoForm.email.value.trim(),
          phone: infoForm.phone.value.trim(),
          address: infoForm.address.value.trim()
        };
        setUsers(users);
        setFlash(msgFlash, "Informations mises à jour.", true);
      });
    }

    const orders = getOrders().filter((o) => o.userId === user.id);
    if (ordersWrap) {
      if (!orders.length) {
        ordersWrap.innerHTML = `<p class="muted">Aucune commande pour le moment.</p>`;
      } else {
        ordersWrap.innerHTML = orders
          .map(
            (o) => `
            <article class="summary" style="margin-bottom:.6rem;">
              <p><strong>#${o.id}</strong> - ${new Date(o.createdAt).toLocaleString("fr-FR")}</p>
              <p>Total: <strong>${money(o.total)}</strong></p>
              <span class="pill ${statusClass(o.status)}">${o.status}</span>
            </article>
          `
          )
          .join("");
      }
    }

    if (orderSelect) {
      orderSelect.innerHTML =
        `<option value="">Sans commande spécifique</option>` +
        orders.map((o) => `<option value="${o.id}">${o.id} (${o.status})</option>`).join("");
    }

    supportForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      const message = supportForm.message.value.trim();
      if (!message) {
        setFlash(msgFlash, "Merci de saisir votre message.", false);
        return;
      }
      const messages = getMessages();
      messages.unshift({
        id: uid("msg"),
        userId: user.id,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        subject: "Support commande",
        message,
        orderId: supportForm.orderId.value || null,
        type: "order_support",
        status: "new",
        createdAt: nowIso()
      });
      setMessages(messages);
      supportForm.reset();
      setFlash(msgFlash, "Message envoyé au service client.", true);
    });
  }

  function contactInit() {
    const contactForm = document.getElementById("contactForm");
    const customForm = document.getElementById("customRequestForm");
    const flash = document.getElementById("contactFlash");
    if (!contactForm && !customForm) return;
    const user = getCurrentUser();

    function saveMessage(data, type) {
      const messages = getMessages();
      messages.unshift({
        id: uid("msg"),
        userId: user ? user.id : null,
        status: "new",
        type,
        createdAt: nowIso(),
        ...data
      });
      setMessages(messages);
    }

    contactForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = {
        name: contactForm.name.value.trim(),
        email: contactForm.email.value.trim(),
        subject: contactForm.subject.value.trim(),
        message: contactForm.message.value.trim()
      };
      if (Object.values(data).some((v) => !v)) {
        setFlash(flash, "Merci de remplir tous les champs de contact.", false);
        return;
      }
      saveMessage(data, "contact");
      contactForm.reset();
      setFlash(flash, "Message contact envoyé.", true);
    });

    customForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      const request = customForm.customRequest.value.trim();
      if (!request) {
        setFlash(flash, "Merci de saisir votre demande personnalisée.", false);
        return;
      }
      saveMessage(
        {
          name: user ? `${user.firstName} ${user.lastName}` : "Visiteur",
          email: user ? user.email : "non-renseigne@demo.local",
          subject: "Demande personnalisée",
          message: request
        },
        "custom_request"
      );
      customForm.reset();
      setFlash(flash, "Demande personnalisée envoyée.", true);
    });
  }

  function adminLoginInit() {
    const form = document.getElementById("adminLoginForm");
    const flash = document.getElementById("adminLoginFlash");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = form.email.value.trim().toLowerCase();
      const password = form.password.value;
      if (email === window.MazalData.admin.email && password === window.MazalData.admin.password) {
        localStorage.setItem(KEYS.adminAuth, "1");
        window.location.href = "index.html";
      } else {
        setFlash(flash, "Accès admin refusé.", false);
      }
    });
  }

  function adminInit() {
    if (localStorage.getItem(KEYS.adminAuth) !== "1") {
      window.location.href = "login.html";
      return;
    }
    const logout = document.getElementById("adminLogout");
    logout?.addEventListener("click", () => {
      localStorage.removeItem(KEYS.adminAuth);
      window.location.href = "login.html";
    });

    const tabs = document.querySelectorAll("[data-admin-tab]");
    const panels = document.querySelectorAll("[data-panel]");
    tabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.dataset.adminTab;
        panels.forEach((p) => p.classList.toggle("hidden", p.dataset.panel !== tab));
      });
    });

    renderAdminStats();
    renderAdminProducts();
    renderAdminOrders();
    renderAdminClients();
    renderAdminMessages();
  }

  function renderAdminStats() {
    const orders = getOrders();
    const users = getUsers();
    const views = getViews();
    const products = getProducts();
    const revenue = orders
      .filter((o) => String(o.paymentStatus).toLowerCase().includes("pay"))
      .reduce((sum, o) => sum + o.total, 0);
    const top = Object.entries(views)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id, count]) => {
        const p = products.find((x) => x.id === id);
        return p ? `${p.name} (${count})` : `${id} (${count})`;
      })
      .join(", ");

    const countEl = document.getElementById("statOrders");
    const revEl = document.getElementById("statRevenue");
    const clientEl = document.getElementById("statClients");
    const topEl = document.getElementById("statTop");
    if (countEl) countEl.textContent = String(orders.length);
    if (revEl) revEl.textContent = money(revenue);
    if (clientEl) clientEl.textContent = String(users.length);
    if (topEl) topEl.textContent = top || "Pas encore de vues";
  }

  function renderAdminProducts() {
    const body = document.getElementById("adminProductsBody");
    const form = document.getElementById("adminProductForm");
    if (!body || !form) return;

    function render() {
      const products = getProducts();
      body.innerHTML = products
        .map(
          (p) => `
          <tr>
            <td>${p.id}</td>
            <td>${p.name}</td>
            <td>${p.category}</td>
            <td>${money(p.price)}</td>
            <td>
              <button class="btn btn-outline btn-small" data-action="edit-product" data-id="${p.id}">Modifier</button>
              <button class="btn btn-danger btn-small" data-action="delete-product" data-id="${p.id}">Supprimer</button>
            </td>
          </tr>
        `
        )
        .join("");
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const product = {
        id: uid("swim"),
        name: form.name.value.trim(),
        description: form.description.value.trim(),
        price: Number(form.price.value),
        category: form.category.value.trim(),
        colors: form.colors.value.split(",").map((x) => x.trim()).filter(Boolean),
        sizes: form.sizes.value.split(",").map((x) => x.trim()).filter(Boolean),
        image: form.image.value.trim()
      };
      if (!product.name || !product.description || !product.image || !product.price) return;
      const products = getProducts();
      products.unshift(product);
      setProducts(products);
      form.reset();
      render();
      renderAdminStats();
    });

    body.addEventListener("click", (e) => {
      const editBtn = e.target.closest("button[data-action='edit-product']");
      const delBtn = e.target.closest("button[data-action='delete-product']");
      if (delBtn) {
        const id = delBtn.dataset.id;
        setProducts(getProducts().filter((p) => p.id !== id));
        render();
        renderAdminStats();
      }
      if (editBtn) {
        const id = editBtn.dataset.id;
        const products = getProducts();
        const idx = products.findIndex((p) => p.id === id);
        if (idx < 0) return;
        const p = products[idx];
        const name = prompt("Nom du produit", p.name);
        if (!name) return;
        const price = Number(prompt("Prix", String(p.price)) || p.price);
        const desc = prompt("Description", p.description) || p.description;
        products[idx] = { ...p, name, price, description: desc };
        setProducts(products);
        render();
      }
    });

    render();
  }

  function renderAdminOrders() {
    const body = document.getElementById("adminOrdersBody");
    if (!body) return;

    function render() {
      const orders = getOrders();
      body.innerHTML = orders
        .map(
          (o) => `
          <tr>
            <td>${o.id}</td>
            <td>${o.customer.firstName} ${o.customer.lastName}</td>
            <td>${money(o.total)}</td>
            <td>
              <select data-action="order-status" data-id="${o.id}">
                ${window.MazalData.orderStatuses
                  .map(
                    (s) =>
                      `<option value="${s}" ${s === o.status ? "selected" : ""}>${s}</option>`
                  )
                  .join("")}
              </select>
            </td>
            <td>${o.items.map((i) => `${i.name} x${i.qty}`).join(", ")}</td>
          </tr>
        `
        )
        .join("");
    }

    body.addEventListener("change", (e) => {
      const select = e.target.closest("select[data-action='order-status']");
      if (!select) return;
      const id = select.dataset.id;
      const status = select.value;
      const orders = getOrders().map((o) => (o.id === id ? { ...o, status } : o));
      setOrders(orders);
      render();
    });

    render();
  }

  function renderAdminClients() {
    const body = document.getElementById("adminClientsBody");
    if (!body) return;
    const users = getUsers();
    body.innerHTML = users
      .map(
        (u) => `
      <tr>
        <td>${u.firstName} ${u.lastName}</td>
        <td>${u.email}</td>
        <td>${u.phone}</td>
        <td>${u.address}</td>
      </tr>
    `
      )
      .join("");
  }

  function renderAdminMessages() {
    const body = document.getElementById("adminMessagesBody");
    if (!body) return;

    function render() {
      const messages = getMessages();
      body.innerHTML = messages
        .map(
          (m) => `
            <tr>
              <td>${m.name}</td>
              <td>${m.email}</td>
              <td>${m.subject}</td>
              <td>${m.message}</td>
              <td>${m.orderId || "-"}</td>
              <td><span class="pill ${m.status === "read" ? "status-paid" : "status-pending"}">${m.status}</span></td>
              <td>
                <button class="btn btn-outline btn-small" data-action="mark-read" data-id="${m.id}">Lu</button>
                <button class="btn btn-danger btn-small" data-action="delete-msg" data-id="${m.id}">Supprimer</button>
              </td>
            </tr>
          `
        )
        .join("");
    }

    body.addEventListener("click", (e) => {
      const readBtn = e.target.closest("button[data-action='mark-read']");
      const delBtn = e.target.closest("button[data-action='delete-msg']");
      if (readBtn) {
        const id = readBtn.dataset.id;
        const messages = getMessages().map((m) => (m.id === id ? { ...m, status: "read" } : m));
        setMessages(messages);
        render();
      }
      if (delBtn) {
        const id = delBtn.dataset.id;
        setMessages(getMessages().filter((m) => m.id !== id));
        render();
      }
    });

    render();
  }

  document.addEventListener("DOMContentLoaded", () => {
    commonInit();
    const page = document.body.dataset.page;
    if (page === "home") homeInit();
    if (page === "catalog") catalogInit();
    if (page === "product") productInit();
    if (page === "cart") cartInit();
    if (page === "checkout") checkoutInit();
    if (page === "payment") paymentInit();
    if (page === "login") loginInit();
    if (page === "register") registerInit();
    if (page === "account") accountInit();
    if (page === "contact") contactInit();
    if (page === "admin-login") adminLoginInit();
    if (page === "admin-dashboard") adminInit();
  });
})();




