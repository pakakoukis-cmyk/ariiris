const KEY = "shopping-lists-v1";
let state = load();
let currentId = null;

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.lists)) return s;
  } catch (e) {}
  return {
    lists: [
      { id: uid(), name: "Ηλεκτρονικά", items: [] },
      { id: uid(), name: "Ρούχα", items: [] }
    ]
  };
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
}

const $ = id => document.getElementById(id);
const eur = n => n.toLocaleString("el-GR", { style: "currency", currency: "EUR" });
const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function currentList() {
  return state.lists.find(l => l.id === currentId);
}

function show(screen) {
  document.querySelectorAll(".screen").forEach(s =>
    s.classList.toggle("active", s.id === screen));
}

function renderHome() {
  $("list-cards").innerHTML = state.lists.map(l => {
    const done = l.items.filter(i => i.bought).length;
    return `<li class="card" data-id="${l.id}">
      <div><strong>${esc(l.name)}</strong><small>${done}/${l.items.length} αγορασμένα</small></div>
      <span class="arrow">›</span>
    </li>`;
  }).join("") || `<li class="empty">Δεν έχεις λίστες ακόμα.</li>`;
}

function renderDetail() {
  const list = currentList();
  if (!list) { show("home"); renderHome(); return; }

  $("detail-title").textContent = list.name;

  const groups = {};
  list.items.forEach(i => {
    (groups[i.sub] = groups[i.sub] || []).push(i);
  });

  $("groups").innerHTML = Object.keys(groups).map(sub => `
    <h3>${esc(sub)}</h3>
    <ul class="items">
      ${groups[sub].map(i => `
        <li class="${i.bought ? "bought" : ""}">
          <label>
            <input type="checkbox" data-item="${i.id}" ${i.bought ? "checked" : ""}>
            <span>${esc(i.name)}</span>
          </label>
          <span class="price">${eur(i.price)}</span>
          <button class="del" data-del="${i.id}" aria-label="Διαγραφή">×</button>
        </li>`).join("")}
    </ul>`).join("") || `<p class="empty">Πρόσθεσε το πρώτο προϊόν από πάνω.</p>`;

  const total = list.items.reduce((s, i) => s + i.price, 0);
  const bought = list.items.filter(i => i.bought).reduce((s, i) => s + i.price, 0);
  $("total").textContent = eur(total);
  $("bought-total").textContent = eur(bought);
}

// Λίστες στην αρχική
$("list-cards").addEventListener("click", e => {
  const card = e.target.closest(".card");
  if (!card) return;
  currentId = card.dataset.id;
  renderDetail();
  show("detail");
});

$("new-list").addEventListener("click", () => {
  const name = prompt("Όνομα νέας λίστας:");
  if (!name || !name.trim()) return;
  state.lists.push({ id: uid(), name: name.trim(), items: [] });
  save();
  renderHome();
});

// Πλοήγηση
$("back").addEventListener("click", () => {
  currentId = null;
  show("home");
  renderHome();
});

$("delete-list").addEventListener("click", () => {
  const list = currentList();
  if (!list || !confirm(`Διαγραφή της λίστας "${list.name}";`)) return;
  state.lists = state.lists.filter(l => l.id !== currentId);
  save();
  currentId = null;
  show("home");
  renderHome();
});

// Προσθήκη στοιχείου
$("add-form").addEventListener("submit", e => {
  e.preventDefault();
  const list = currentList();
  if (!list) return;
  const price = parseFloat($("item-price").value.replace(",", ".")) || 0;
  list.items.push({
    id: uid(),
    name: $("item-name").value.trim(),
    sub: $("item-sub").value.trim(),
    price,
    bought: false
  });
  e.target.reset();
  save();
  renderDetail();
});

// Checkbox "αγοράστηκε" και διαγραφή στοιχείου
$("groups").addEventListener("change", e => {
  const id = e.target.dataset.item;
  const list = currentList();
  if (!id || !list) return;
  const item = list.items.find(i => i.id === id);
  if (item) item.bought = e.target.checked;
  save();
  renderDetail();
});

$("groups").addEventListener("click", e => {
  const id = e.target.dataset.del;
  const list = currentList();
  if (!id || !list) return;
  list.items = list.items.filter(i => i.id !== id);
  save();
  renderDetail();
});

renderHome();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}
