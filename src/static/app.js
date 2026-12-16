const state = { products: [], suppliers: [], offers: [] };
const money = value => `PKR ${Number(value).toLocaleString('en-PK', { maximumFractionDigits: 2 })}`;
const escapeHtml = value => String(value ?? '').replace(/[&<>\"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', "'": '&#39;' }[char]));
async function api(url, options = {}) {
  const { headers = {}, ...rest } = options;
  const response = await fetch(url, { ...rest, headers: { 'Content-Type': 'application/json', ...headers } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || body.message || `Request failed (${response.status})`);
  return body;
}
function fillSelect(id, items, label, value = 'id') {
  const select = document.getElementById(id);
  const previous = select.value;
  select.innerHTML = items.map(item => `<option value="${item[value]}">${label(item)}</option>`).join('');
  if (items.some(item => String(item[value]) === previous)) select.value = previous;
}
function renderOffers() {
  const selected = document.getElementById('product-filter').value;
  const quality = document.getElementById('quality-filter').value;
  const offers = state.offers.filter(o => (!selected || String(o.product_id) === selected) && (!quality || o.quality === quality));
  const target = document.getElementById('price-rows');
  if (!offers.length) { target.innerHTML = '<tr><td colspan="7" class="empty">No supplier offers available.</td></tr>'; return; }
  target.innerHTML = offers.map(o => `<tr><td><strong>${escapeHtml(o.product)}</strong><br><small>${escapeHtml(o.category)} · per ${escapeHtml(o.unit)}</small></td><td>${escapeHtml(o.supplier)}</td><td>${escapeHtml(o.location)}</td><td><span class="quality">${escapeHtml(o.quality)}</span></td><td class="rating">★ ${Number(o.rating).toFixed(1)}</td><td class="price">${money(o.price)}</td><td><button class="choose-btn" data-product="${o.product_id}" data-supplier="${o.supplier_id}">Choose</button></td></tr>`).join('');
  target.querySelectorAll('.choose-btn').forEach(button => button.addEventListener('click', () => {
    document.getElementById('order-product').value = button.dataset.product;
    document.getElementById('order-supplier').value = button.dataset.supplier;
    syncPrice(); document.getElementById('order-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }));
}
function syncPrice() {
  const product = document.getElementById('order-product').value;
  const supplier = document.getElementById('order-supplier').value;
  const offer = state.offers.find(o => String(o.product_id) === product && String(o.supplier_id) === supplier);
  document.getElementById('selected-price').value = offer ? `${money(offer.price)} / ${offer.unit}` : 'No offer for this combination';
}
async function loadOrders() {
  const [orders, stats] = await Promise.all([api('/api/orders'), api('/api/stats')]);
  document.getElementById('order-count').textContent = stats.order_count;
  document.getElementById('orders-list').innerHTML = orders.length ? orders.map(o => `<div class="order-row"><div><strong>#${o.id} · ${escapeHtml(o.product)}</strong><small>${escapeHtml(o.retailer_name)} · ${escapeHtml(o.supplier)} · ${o.quantity} ${escapeHtml(o.unit)} · ${escapeHtml(o.status)}</small></div><div class="order-total">${money(o.total)}</div></div>`).join('') : '<p class="empty">No orders yet. Place your first demo order above.</p>';
}
async function load() {
  try {
    [state.products, state.suppliers, state.offers] = await Promise.all([api('/api/products'), api('/api/suppliers'), api('/api/prices')]);
    document.getElementById('product-count').textContent = state.products.length;
    document.getElementById('supplier-count').textContent = state.suppliers.length;
    fillSelect('product-filter', [{ id: '', name: 'All products' }, ...state.products], p => p.name);
    fillSelect('order-product', state.products, p => p.name);
    fillSelect('price-product', state.products, p => p.name);
    fillSelect('order-supplier', state.suppliers, s => `${s.name} · ★ ${Number(s.rating).toFixed(1)}`);
    fillSelect('price-supplier', state.suppliers, s => s.name);
    document.getElementById('app-version').textContent = (await api('/health')).version;
    renderOffers(); await loadOrders(); syncPrice();
  } catch (error) { console.error(error); document.getElementById('price-rows').innerHTML = `<tr><td colspan="7" class="empty">Could not load data: ${error.message}</td></tr>`; }
}
document.getElementById('product-filter').addEventListener('change', renderOffers);
document.getElementById('quality-filter').addEventListener('change', renderOffers);
document.getElementById('order-product').addEventListener('change', syncPrice);
document.getElementById('order-supplier').addEventListener('change', syncPrice);
document.getElementById('refresh').addEventListener('click', loadOrders);
document.getElementById('order-form').addEventListener('submit', async event => {
  event.preventDefault(); const message = document.getElementById('order-message'); message.textContent = 'Submitting order…';
  try { const result = await api('/api/orders', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(event.target))) }); message.textContent = `Order #${result.order_id} placed. Total: ${money(result.total)}.`; await loadOrders(); }
  catch (error) { message.textContent = error.message; }
});
document.getElementById('price-form').addEventListener('submit', async event => {
  event.preventDefault(); const message = document.getElementById('price-message'); message.textContent = 'Publishing price…';
  try { await api('/api/prices', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(event.target))) }); message.textContent = 'Price updated successfully.'; state.offers = await api('/api/prices'); renderOffers(); syncPrice(); }
  catch (error) { message.textContent = error.message; }
});
load();
