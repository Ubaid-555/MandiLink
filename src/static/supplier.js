const state = { products: [], suppliers: [], offers: [], orders: [], activeSupplierId: '' };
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
function activeSupplier() { return state.suppliers.find(item => String(item.id) === String(state.activeSupplierId)); }
function renderSupplier() {
  const supplier = activeSupplier();
  const offers = state.offers.filter(offer => String(offer.supplier_id) === String(state.activeSupplierId));
  const orders = state.orders.filter(order => order.supplier === supplier?.name);
  document.getElementById('active-supplier-name').textContent = supplier ? supplier.name : 'Choose your supplier profile';
  document.getElementById('active-supplier-location').textContent = supplier ? supplier.location : 'Select a profile to manage its offers';
  document.getElementById('listing-count').textContent = offers.length;
  document.getElementById('supplier-order-count').textContent = orders.length;
  document.getElementById('supplier-order-value').textContent = money(orders.reduce((sum, order) => sum + Number(order.total), 0));
  const listingTarget = document.getElementById('listing-rows');
  listingTarget.innerHTML = offers.length ? offers.map(offer => `<tr><td><strong>${escapeHtml(offer.product)}</strong><small class="table-subline">per ${escapeHtml(offer.unit)}</small></td><td>${escapeHtml(offer.category)}</td><td><span class="quality-pill ${offer.quality === 'A Grade' ? 'quality-a' : 'quality-b'}">${escapeHtml(offer.quality)}</span></td><td><strong class="table-price">${money(offer.price)}</strong></td><td>${escapeHtml(offer.updated_at || '—')}</td></tr>`).join('') : '<tr><td colspan="5" class="empty">No listings for this supplier yet.</td></tr>';
  const orderTarget = document.getElementById('supplier-orders-list');
  orderTarget.innerHTML = orders.length ? orders.map(order => `<div class="order-item"><div class="order-item-main"><span class="order-number">ORDER #${order.id}</span><strong>${escapeHtml(order.product)} · ${order.quantity} ${escapeHtml(order.unit)}</strong><small>Buyer: ${escapeHtml(order.retailer_name)}</small></div><div class="order-item-end"><strong>${money(order.total)}</strong><span class="status-pill">${escapeHtml(order.status)}</span></div></div>`).join('') : '<p class="empty">No orders received for this supplier yet.</p>';
}
async function load() {
  try {
    [state.products, state.suppliers, state.offers, state.orders] = await Promise.all([api('/api/products'), api('/api/suppliers'), api('/api/prices'), api('/api/orders')]);
    fillSelect('supplier-profile', state.suppliers, supplier => supplier.name);
    fillSelect('price-supplier', state.suppliers, supplier => supplier.name);
    fillSelect('price-product', state.products, product => `${product.name} · ${product.category}`);
    document.getElementById('app-version').textContent = (await api('/health')).version;
    state.activeSupplierId = document.getElementById('supplier-profile').value || String(state.suppliers[0]?.id || '');
    document.getElementById('supplier-profile').value = state.activeSupplierId;
    document.getElementById('price-supplier').value = state.activeSupplierId;
    renderSupplier();
  } catch (error) {
    console.error(error);
    document.getElementById('listing-rows').innerHTML = `<tr><td colspan="5" class="empty">Could not load supplier data: ${escapeHtml(error.message)}</td></tr>`;
  }
}
document.getElementById('supplier-profile').addEventListener('change', event => {
  state.activeSupplierId = event.target.value;
  document.getElementById('price-supplier').value = event.target.value;
  renderSupplier();
});
document.getElementById('price-supplier').addEventListener('change', event => {
  document.getElementById('supplier-profile').value = event.target.value;
  state.activeSupplierId = event.target.value;
  renderSupplier();
});
document.getElementById('refresh-supplier-orders').addEventListener('click', async () => {
  try { state.orders = await api('/api/orders'); renderSupplier(); }
  catch (error) { document.getElementById('supplier-orders-list').textContent = error.message; }
});
document.getElementById('price-form').addEventListener('submit', async event => {
  event.preventDefault();
  const message = document.getElementById('price-message');
  message.textContent = 'Publishing your price…';
  try {
    const payload = Object.fromEntries(new FormData(event.target));
    await api('/api/prices', { method: 'POST', body: JSON.stringify(payload) });
    message.textContent = 'Price updated successfully. Retailers can now see your latest offer.';
    state.offers = await api('/api/prices');
    renderSupplier();
  } catch (error) { message.textContent = error.message; }
});
load();
