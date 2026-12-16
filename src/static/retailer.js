const state = { products: [], suppliers: [], offers: [] };
const money = value => `PKR ${Number(value).toLocaleString('en-PK', { maximumFractionDigits: 2 })}`;
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
async function api(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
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
  const productFilter = document.getElementById('product-filter').value;
  const qualityFilter = document.getElementById('quality-filter').value;
  const search = document.getElementById('search-product').value.trim().toLowerCase();
  const offers = state.offers.filter(offer =>
    (!productFilter || String(offer.product_id) === productFilter) &&
    (!qualityFilter || offer.quality === qualityFilter) &&
    (!search || `${offer.product} ${offer.category} ${offer.supplier}`.toLowerCase().includes(search))
  );
  const target = document.getElementById('price-rows');
  if (!offers.length) {
    target.innerHTML = '<tr><td colspan="7" class="empty">No matching supplier offers. Try changing your filters.</td></tr>';
    return;
  }
  target.innerHTML = offers.map(offer => `<tr>
    <td><strong>${escapeHtml(offer.product)}</strong><small class="table-subline">${escapeHtml(offer.category)} · per ${escapeHtml(offer.unit)}</small></td>
    <td><strong class="supplier-name-cell">${escapeHtml(offer.supplier)}</strong></td>
    <td>${escapeHtml(offer.location)}</td>
    <td><span class="quality-pill ${offer.quality === 'A Grade' ? 'quality-a' : 'quality-b'}">${escapeHtml(offer.quality)}</span></td>
    <td><span class="rating-star">★</span> ${Number(offer.rating).toFixed(1)}</td>
    <td><strong class="table-price">${money(offer.price)}</strong><small class="table-subline">per ${escapeHtml(offer.unit)}</small></td>
    <td><button class="small-action" type="button" data-product="${offer.product_id}" data-supplier="${offer.supplier_id}">Select</button></td>
  </tr>`).join('');
  target.querySelectorAll('.small-action').forEach(button => button.addEventListener('click', () => {
    document.getElementById('order-product').value = button.dataset.product;
    document.getElementById('order-supplier').value = button.dataset.supplier;
    syncPrice();
    document.getElementById('checkout').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }));
}
function syncPrice() {
  const product = document.getElementById('order-product').value;
  const supplier = document.getElementById('order-supplier').value;
  const offer = state.offers.find(item => String(item.product_id) === product && String(item.supplier_id) === supplier);
  document.getElementById('selected-price').value = offer ? `${money(offer.price)} / ${offer.unit}` : 'No offer for this combination';
}
async function loadOrders() {
  const [orders, stats] = await Promise.all([api('/api/orders'), api('/api/stats')]);
  document.getElementById('order-count').textContent = stats.order_count;
  const target = document.getElementById('orders-list');
  target.innerHTML = orders.length ? orders.map(order => `<div class="order-item"><div class="order-item-main"><span class="order-number">ORDER #${order.id}</span><strong>${escapeHtml(order.product)} · ${order.quantity} ${escapeHtml(order.unit)}</strong><small>${escapeHtml(order.retailer_name)} · ${escapeHtml(order.supplier)}</small></div><div class="order-item-end"><strong>${money(order.total)}</strong><span class="status-pill">${escapeHtml(order.status)}</span></div></div>`).join('') : '<p class="empty">No orders yet. Your first order will appear here.</p>';
}
async function load() {
  try {
    [state.products, state.suppliers, state.offers] = await Promise.all([api('/api/products'), api('/api/suppliers'), api('/api/prices')]);
    document.getElementById('product-count').textContent = state.products.length;
    document.getElementById('supplier-count').textContent = state.suppliers.length;
    fillSelect('product-filter', [{ id: '', name: 'All products' }, ...state.products], product => product.name);
    fillSelect('order-product', state.products, product => product.name);
    fillSelect('order-supplier', state.suppliers, supplier => `${supplier.name} · ★ ${Number(supplier.rating).toFixed(1)}`);
    document.getElementById('app-version').textContent = (await api('/health')).version;
    renderOffers();
    await loadOrders();
    syncPrice();
  } catch (error) {
    console.error(error);
    document.getElementById('price-rows').innerHTML = `<tr><td colspan="7" class="empty">Could not load marketplace data: ${escapeHtml(error.message)}</td></tr>`;
  }
}
document.getElementById('product-filter').addEventListener('change', renderOffers);
document.getElementById('quality-filter').addEventListener('change', renderOffers);
document.getElementById('search-product').addEventListener('input', renderOffers);
document.getElementById('order-product').addEventListener('change', syncPrice);
document.getElementById('order-supplier').addEventListener('change', syncPrice);
document.getElementById('refresh-orders').addEventListener('click', loadOrders);
document.getElementById('order-form').addEventListener('submit', async event => {
  event.preventDefault();
  const message = document.getElementById('order-message');
  message.textContent = 'Submitting your order…';
  try {
    const result = await api('/api/orders', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(event.target))) });
    message.textContent = `Order #${result.order_id} placed successfully. Total: ${money(result.total)}.`;
    await loadOrders();
  } catch (error) { message.textContent = error.message; }
});
load();
