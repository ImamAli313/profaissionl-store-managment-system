// -------------------------------------------------------------
// APEX STORE MANAGEMENT & POS CORE LOGIC
// -------------------------------------------------------------

// Global App State
let inventory = JSON.parse(localStorage.getItem('store_inventory')) || [];
let transactions = JSON.parse(localStorage.getItem('store_transactions')) || [];
let cart = [];
let isEditing = false;
let currentEditId = null;
let activeTab = 'dashboard';
let qrcodeInstance = null;

// Default Inventory Seed (if storage is completely empty)
const DEFAULT_PRODUCTS = [
    { id: "101", name: "Premium White Bread", sku: "APX-001", category: "groceries", price: 120, stock: 15, image: "https://images.unsplash.com/photo-1598373182133-52452f7691ef?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3" },
    { id: "102", name: "Organic Farm Eggs (Dozen)", sku: "APX-002", category: "groceries", price: 340, stock: 8, image: "https://images.unsplash.com/photo-1598965402089-897ce52e8355?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3" },
    { id: "103", name: "Wireless Bluetooth Mouse", sku: "APX-003", category: "electronics", price: 1250, stock: 4, image: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3" },
    { id: "104", name: "Modern Leather Notebook", sku: "APX-004", category: "stationery", price: 450, stock: 22, image: "https://images.unsplash.com/photo-1531346878377-a54483b14dc0?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3" },
    { id: "105", name: "Unisex Cotton Hoodie Black", sku: "APX-005", category: "clothing", price: 2800, stock: 3, image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3" },
    { id: "106", name: "Instant coffee Blend 200g", sku: "APX-006", category: "groceries", price: 950, stock: 0, image: "https://images.unsplash.com/photo-1559525839-b184a4d698c7?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3" }
];

if (inventory.length === 0) {
    inventory = DEFAULT_PRODUCTS;
    localStorage.setItem('store_inventory', JSON.stringify(inventory));
}

// -------------------------------------------------------------
// DOM ELEMENTS
// -------------------------------------------------------------
const navbarButtons = document.querySelectorAll('.nav-btn');
const viewPanels = document.querySelectorAll('.view-panel');
const viewTitle = document.getElementById('current-view-title');
const viewSubtitle = document.querySelector('.header-subtitle');
const headerDatetime = document.getElementById('header-datetime');
const themeToggle = document.getElementById('theme-toggle');

// Dashboard Elements
const dashTotalSales = document.getElementById('dash-total-sales');
const dashTotalTransactions = document.getElementById('dash-total-transactions');
const dashLowStockCount = document.getElementById('dash-low-stock-count');
const dashLowStockBadge = document.getElementById('dash-low-stock-badge');
const dashboardStockAlerts = document.getElementById('dashboard-stock-alerts');
const dashboardRecentSales = document.getElementById('dashboard-recent-sales');

// POS Elements
const posSearchInput = document.getElementById('pos-search-input');
const posCategoryTabs = document.getElementById('pos-category-tabs');
const posProductsGrid = document.getElementById('pos-products-grid');
const posCartItems = document.getElementById('pos-cart-items');
const posCalcSubtotal = document.getElementById('pos-calc-subtotal');
const posCalcTotal = document.getElementById('pos-calc-total');
const posCashReceived = document.getElementById('pos-cash-received');
const posChangeDue = document.getElementById('pos-change-due');
const posCheckoutBtn = document.getElementById('pos-checkout-btn');
const clearCartBtn = document.getElementById('clear-cart-btn');

// Inventory Elements
const productForm = document.getElementById('product-form');
const formHeading = document.getElementById('form-heading');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');
const productIdInput = document.getElementById('product-id');
const productNameInput = document.getElementById('product-name');
const productSkuInput = document.getElementById('product-sku');
const productCategorySelect = document.getElementById('product-category');
const productPriceInput = document.getElementById('product-price');
const productStockInput = document.getElementById('product-stock');
const productImageInput = document.getElementById('product-image');

const inventorySearchInput = document.getElementById('inventory-search-input');
const inventoryFilterCategory = document.getElementById('inventory-filter-category');
const inventoryFilterStock = document.getElementById('inventory-filter-stock');
const inventoryTableBody = document.getElementById('inventory-table-body');

// Transaction Log Elements
const transactionSearchInput = document.getElementById('transaction-search-input');
const transactionsTableBody = document.getElementById('transactions-table-body');

// Modal Elements
const receiptModal = document.getElementById('receipt-modal');
const receiptNumber = document.getElementById('receipt-number');
const receiptDate = document.getElementById('receipt-date');
const receiptItemsBody = document.getElementById('receipt-items');
const receiptSubtotalVal = document.getElementById('receipt-subtotal-val');
const receiptTotalAmount = document.getElementById('receipt-total-amount');
const receiptCashPaid = document.getElementById('receipt-cash-paid');
const receiptChangeReturned = document.getElementById('receipt-change-returned');
const receiptQrcode = document.getElementById('receipt-qrcode');
const closeModalBtn = document.getElementById('close-modal-btn');


// -------------------------------------------------------------
// APP INITIALIZATION
// -------------------------------------------------------------
function init() {
    setupDateTime();
    setupTheme();
    setupNavigation();
    setupEventListeners();
    
    // Initial Render
    refreshCurrentView();
}

// -------------------------------------------------------------
// HELPER FUNCTIONS
// -------------------------------------------------------------
function formatPrice(value) {
    const num = parseFloat(value);
    return `Rs ${(isNaN(num) ? 0 : num).toFixed(2)}`;
}

function generateSKU(name, category) {
    const prefix = (category ? category.slice(0, 3) : "GEN").toUpperCase();
    const random = Math.floor(100 + Math.random() * 900);
    return `${prefix}-${random}`;
}

// Setup real-time date/time in header
function setupDateTime() {
    const updateTime = () => {
        const now = new Date();
        const options = { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit',
            hour12: true 
        };
        headerDatetime.textContent = now.toLocaleString('en-US', options);
    };
    updateTime();
    setInterval(updateTime, 1000);
}

// Theme toggling utilities
function setupTheme() {
    const savedTheme = localStorage.getItem('store_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    
    themeToggle.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('store_theme', newTheme);
    });
}

// Tab View navigation handles
function setupNavigation() {
    navbarButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.getAttribute('data-tab');
            switchTab(tab);
        });
    });
}

function switchTab(tab) {
    activeTab = tab;
    
    // Update Sidebar state
    navbarButtons.forEach(btn => {
        if (btn.getAttribute('data-tab') === tab) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    // Update Panel displays
    viewPanels.forEach(panel => {
        if (panel.id === `view-${tab}`) {
            panel.classList.add('active');
        } else {
            panel.classList.remove('active');
        }
    });
    
    // Update Header Text details
    switch (tab) {
        case 'dashboard':
            viewTitle.textContent = "Dashboard";
            viewSubtitle.textContent = "Real-time store performance, stats and warnings.";
            break;
        case 'pos':
            viewTitle.textContent = "POS Checkout Register";
            viewSubtitle.textContent = "Search products, adjust quantities, process payments, and print receipts.";
            break;
        case 'inventory':
            viewTitle.textContent = "Warehouse Stock Records";
            viewSubtitle.textContent = "Review products, track inventory stock, and manage details.";
            break;
        case 'transactions':
            viewTitle.textContent = "Checkout Log Ledger";
            viewSubtitle.textContent = "View historic transactions, search receipt codes, and reprint.";
            break;
    }
    
    // Render view specific components
    refreshCurrentView();
}

function refreshCurrentView() {
    if (activeTab === 'dashboard') {
        renderDashboard();
    } else if (activeTab === 'pos') {
        renderCatalog();
        renderCart();
    } else if (activeTab === 'inventory') {
        renderInventoryTable();
    } else if (activeTab === 'transactions') {
        renderTransactionsLog();
    }
}

// -------------------------------------------------------------
// EVENT LISTENERS REGISTER
// -------------------------------------------------------------
function setupEventListeners() {
    // POS Register inputs
    posSearchInput.addEventListener('input', renderCatalog);
    
    // Category Tabs click listeners
    posCategoryTabs.addEventListener('click', (e) => {
        if (e.target.classList.contains('category-tab')) {
            const tabs = posCategoryTabs.querySelectorAll('.category-tab');
            tabs.forEach(t => t.classList.remove('active'));
            e.target.classList.add('active');
            renderCatalog();
        }
    });
    
    // POS change payment inputs
    posCashReceived.addEventListener('input', updateChangeReturn);
    
    // POS checkout triggers
    posCheckoutBtn.addEventListener('click', handleCheckout);
    
    // POS clear cart trigger
    clearCartBtn.addEventListener('click', () => {
        if (cart.length > 0 && confirm("Are you sure you want to clear current register cart?")) {
            cart = [];
            renderCart();
        }
    });
    
    // Inventory panel form submission
    productForm.addEventListener('submit', handleProductFormSubmit);
    cancelBtn.addEventListener('click', clearProductForm);
    
    // Inventory table search & selectors
    inventorySearchInput.addEventListener('input', renderInventoryTable);
    inventoryFilterCategory.addEventListener('change', renderInventoryTable);
    inventoryFilterStock.addEventListener('change', renderInventoryTable);
    
    // Transactions table search inputs
    transactionSearchInput.addEventListener('input', renderTransactionsLog);
    
    // Modal buttons actions
    closeModalBtn.addEventListener('click', () => {
        receiptModal.classList.add('hidden');
        // If we just checkout, clear the cart to begin fresh POS checkout
        cart = [];
        posCashReceived.value = '';
        posChangeDue.textContent = formatPrice(0);
        refreshCurrentView();
    });
}

// -------------------------------------------------------------
// 1. DASHBOARD VIEW RENDERERS
// -------------------------------------------------------------
function renderDashboard() {
    // 1. Calculations
    let totalRevenue = 0;
    transactions.forEach(t => {
        totalRevenue += parseFloat(t.total);
    });
    
    let lowStockCount = 0;
    const lowStockAlerts = [];
    
    inventory.forEach(p => {
        if (p.stock <= 5) {
            lowStockCount++;
            lowStockAlerts.push(p);
        }
    });
    
    // Update stats cards
    dashTotalSales.textContent = formatPrice(totalRevenue);
    dashTotalTransactions.textContent = transactions.length;
    dashLowStockCount.textContent = lowStockCount;
    dashLowStockBadge.textContent = `${lowStockCount} items warning`;
    
    // 2. Render low stock list panel
    dashboardStockAlerts.innerHTML = '';
    if (lowStockAlerts.length === 0) {
        dashboardStockAlerts.innerHTML = `<div class="empty-state">No low stock items! Store is fully stocked.</div>`;
    } else {
        lowStockAlerts.forEach(p => {
            const stockPct = Math.min(100, Math.max(0, (p.stock / 5) * 100)); // normalized scale
            const alertRow = document.createElement('div');
            alertRow.className = "alert-item";
            alertRow.innerHTML = `
                <div class="alert-info">
                    <h4>${p.name}</h4>
                    <p>SKU: ${p.sku || "N/A"} | Category: ${p.category}</p>
                    <div class="progress-track" title="${p.stock} remaining out of warning threshold">
                        <div class="progress-fill" style="width: ${stockPct}%"></div>
                    </div>
                </div>
                <div class="alert-qty">
                    <span class="alert-badge">${p.stock} Left</span>
                </div>
            `;
            dashboardStockAlerts.appendChild(alertRow);
        });
    }
    
    // 3. Render recent sales list panel (show latest 5 transactions)
    dashboardRecentSales.innerHTML = '';
    if (transactions.length === 0) {
        dashboardRecentSales.innerHTML = `<div class="empty-state">No transactions recorded today yet.</div>`;
    } else {
        const sortedTrans = [...transactions].reverse().slice(0, 5);
        sortedTrans.forEach(t => {
            const itemsCount = t.items.reduce((sum, item) => sum + item.qty, 0);
            const dateStr = new Date(t.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            
            const saleRow = document.createElement('div');
            saleRow.className = "recent-sale-item";
            saleRow.innerHTML = `
                <div class="sale-info">
                    <div class="sale-avatar">#${String(t.id).slice(-3)}</div>
                    <div class="sale-details">
                        <h4>Receipt #${t.id}</h4>
                        <p>${itemsCount} items checkouts at ${dateStr}</p>
                    </div>
                </div>
                <div class="sale-amount">${formatPrice(t.total)}</div>
            `;
            dashboardRecentSales.appendChild(saleRow);
        });
    }
}

// -------------------------------------------------------------
// 2. POS CATALOG & CHECKOUT LOGIC
// -------------------------------------------------------------
function renderCatalog() {
    const searchText = posSearchInput.value.toLowerCase().trim();
    const activeTabElem = posCategoryTabs.querySelector('.category-tab.active');
    const selectedCategory = activeTabElem ? activeTabElem.getAttribute('data-category') : 'all';
    
    posProductsGrid.innerHTML = '';
    
    const filteredProducts = inventory.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(searchText) || (p.sku && p.sku.toLowerCase().includes(searchText));
        const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });
    
    if (filteredProducts.length === 0) {
        posProductsGrid.innerHTML = `<div class="empty-state" style="grid-column: span 12;">No matching items found.</div>`;
        return;
    }
    
    filteredProducts.forEach(p => {
        const card = document.createElement('div');
        let stockClass = '';
        let stockText = `${p.stock} in stock`;
        
        if (p.stock === 0) {
            stockClass = 'out-of-stock';
            stockText = 'Out of Stock';
        } else if (p.stock <= 5) {
            stockClass = 'low-stock';
            stockText = `Low Stock: ${p.stock}`;
        }
        
        card.className = `product-card ${stockClass}`;
        card.innerHTML = `
            <img src="${p.image || 'https://via.placeholder.com/150'}" alt="${p.name}" class="product-card-img">
            <div class="card-category-tag">${p.category}</div>
            <div class="product-card-title">${p.name}</div>
            <div class="product-card-sku">SKU: ${p.sku || "N/A"}</div>
            <div class="product-card-footer">
                <span class="product-card-price">${formatPrice(p.price)}</span>
                <span class="product-card-stock">${stockText}</span>
            </div>
        `;
        
        // Click action card
        if (p.stock > 0) {
            card.addEventListener('click', () => {
                addToCart(p.id);
            });
        } else {
            card.style.cursor = 'not-allowed';
        }
        
        posProductsGrid.appendChild(card);
    });
}

function addToCart(productId) {
    const item = inventory.find(p => String(p.id) === String(productId));
    if (!item) return;
    
    const cartItem = cart.find(c => String(c.id) === String(productId));
    const currentCartQty = cartItem ? cartItem.qty : 0;
    
    if (item.stock <= currentCartQty) {
        alert(`Cannot add more. Insufficient warehouse stock (${item.stock} available).`);
        return;
    }
    
    if (cartItem) {
        cartItem.qty += 1;
    } else {
        cart.push({
            id: item.id,
            name: item.name,
            price: item.price,
            qty: 1
        });
    }
    
    renderCart();
}

function changeCartQty(productId, change) {
    const item = inventory.find(p => String(p.id) === String(productId));
    const cartItem = cart.find(c => String(c.id) === String(productId));
    
    if (!cartItem || !item) return;
    
    const newQty = cartItem.qty + change;
    
    if (newQty <= 0) {
        // Remove item from cart if qty hits 0
        removeFromCart(productId);
        return;
    }
    
    if (newQty > item.stock) {
        alert(`Cannot increase quantity. Insufficient stock in record (${item.stock} available).`);
        return;
    }
    
    cartItem.qty = newQty;
    renderCart();
}

function removeFromCart(productId) {
    cart = cart.filter(c => String(c.id) !== String(productId));
    renderCart();
}

function renderCart() {
    posCartItems.innerHTML = '';
    
    if (cart.length === 0) {
        posCartItems.innerHTML = `
            <tr class="empty-cart-row">
                <td colspan="5">
                    <div class="empty-cart-state">
                        <span class="empty-cart-icon">🛒</span>
                        <p>Cart is currently empty.</p>
                        <small>Click items in the catalog to add them.</small>
                    </div>
                </td>
            </tr>
        `;
        posCalcSubtotal.textContent = formatPrice(0);
        posCalcTotal.textContent = formatPrice(0);
        posCheckoutBtn.disabled = true;
        posCashReceived.disabled = true;
        updateChangeReturn();
        return;
    }
    
    let grandTotal = 0;
    
    cart.forEach(c => {
        const itemTotal = c.price * c.qty;
        grandTotal += itemTotal;
        
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>
                <strong>${c.name}</strong>
            </td>
            <td>${formatPrice(c.price)}</td>
            <td>
                <div class="qty-adjuster">
                    <button class="qty-btn" onclick="changeCartQty('${c.id}', -1)">-</button>
                    <span class="qty-val">${c.qty}</span>
                    <button class="qty-btn" onclick="changeCartQty('${c.id}', 1)">+</button>
                </div>
            </td>
            <td><strong>${formatPrice(itemTotal)}</strong></td>
            <td>
                <button onclick="removeFromCart('${c.id}')" class="btn btn-danger" title="Remove item">X</button>
            </td>
        `;
        posCartItems.appendChild(tr);
    });
    
    posCalcSubtotal.textContent = formatPrice(grandTotal);
    posCalcTotal.textContent = formatPrice(grandTotal);
    posCashReceived.disabled = false;
    posCheckoutBtn.disabled = false;
    
    updateChangeReturn();
}

function updateChangeReturn() {
    const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const cashVal = parseFloat(posCashReceived.value);
    
    if (isNaN(cashVal) || cashVal <= 0) {
        posChangeDue.textContent = formatPrice(0);
        posChangeDue.style.color = 'var(--text-muted)';
        posCheckoutBtn.disabled = cart.length === 0;
        return;
    }
    
    const change = cashVal - totalAmount;
    
    if (change < 0) {
        posChangeDue.textContent = "Underpaid!";
        posChangeDue.style.color = 'var(--brand-danger)';
        posCheckoutBtn.disabled = true; // Block checkouts if customer pays too little
    } else {
        posChangeDue.textContent = formatPrice(change);
        posChangeDue.style.color = 'var(--brand-success)';
        posCheckoutBtn.disabled = false;
    }
}

// Core transaction deduct inventory processing
function handleCheckout() {
    if (cart.length === 0) return;
    
    const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    let cashPaid = parseFloat(posCashReceived.value);
    
    if (isNaN(cashPaid)) {
        // default exact cash change checkout
        cashPaid = totalAmount;
    }
    
    if (cashPaid < totalAmount) {
        alert("Insufficient payment cash received!");
        return;
    }
    
    const changeDue = cashPaid - totalAmount;
    const transactionId = Math.floor(100000 + Math.random() * 900000);
    const transactionDate = new Date().toISOString();
    
    // 1. Deduct Stock from Warehouse Inventory
    cart.forEach(cartItem => {
        const item = inventory.find(p => String(p.id) === String(cartItem.id));
        if (item) {
            item.stock = Math.max(0, item.stock - cartItem.qty);
        }
    });
    
    // Save updated inventory to localStorage
    localStorage.setItem('store_inventory', JSON.stringify(inventory));
    
    // 2. Assemble transaction entry log
    const transactionRecord = {
        id: transactionId,
        date: transactionDate,
        items: [...cart],
        total: totalAmount,
        cashReceived: cashPaid,
        changeDue: changeDue
    };
    
    transactions.push(transactionRecord);
    localStorage.setItem('store_transactions', JSON.stringify(transactions));
    
    // 3. Compile receipt content details
    compileReceiptModal(transactionRecord);
}

function compileReceiptModal(tx) {
    receiptNumber.textContent = `#${tx.id}`;
    
    const dateStr = new Date(tx.date).toLocaleString('en-US', { 
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: true 
    });
    receiptDate.textContent = dateStr;
    
    receiptItemsBody.innerHTML = '';
    tx.items.forEach(c => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${c.name}</strong></td>
            <td>${c.qty}</td>
            <td class="text-right">${formatPrice(c.price)}</td>
            <td class="text-right">${formatPrice(c.price * c.qty)}</td>
        `;
        receiptItemsBody.appendChild(tr);
    });
    
    receiptSubtotalVal.textContent = formatPrice(tx.total);
    receiptTotalAmount.textContent = formatPrice(tx.total);
    receiptCashPaid.textContent = formatPrice(tx.cashReceived);
    receiptChangeReturned.textContent = formatPrice(tx.changeDue);
    
    // Generate QR Code containing billing metadata
    const qrText = `Receipt ID: #${tx.id}\nStore: ZR BABA store\nDate: ${dateStr}\nTotal Due: ${formatPrice(tx.total)}`;
    receiptQrcode.innerHTML = ''; // wipe previous QR
    qrcodeInstance = new QRCode(receiptQrcode, {
        text: qrText,
        width: 128,
        height: 128,
        colorDark : "#0f172a",
        colorLight : "#ffffff",
        correctLevel : QRCode.CorrectLevel.M
    });
    
    // Open Receipt preview popup modal
    receiptModal.classList.remove('hidden');
}


// -------------------------------------------------------------
// 3. INVENTORY MANAGEMENT LAYOUT
// -------------------------------------------------------------
function renderInventoryTable() {
    const searchVal = inventorySearchInput.value.toLowerCase().trim();
    const catVal = inventoryFilterCategory.value;
    const stockVal = inventoryFilterStock.value;
    
    inventoryTableBody.innerHTML = '';
    
    const filtered = inventory.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(searchVal) || (p.sku && p.sku.toLowerCase().includes(searchVal));
        const matchesCat = catVal === 'all' || p.category === catVal;
        
        let matchesStock = true;
        if (stockVal === 'instock') {
            matchesStock = p.stock > 0;
        } else if (stockVal === 'lowstock') {
            matchesStock = p.stock > 0 && p.stock <= 5;
        } else if (stockVal === 'outofstock') {
            matchesStock = p.stock === 0;
        }
        
        return matchesSearch && matchesCat && matchesStock;
    });
    
    if (filtered.length === 0) {
        inventoryTableBody.innerHTML = `<tr><td colspan="6" class="empty-state">No products match your filter search criteria.</td></tr>`;
        return;
    }
    
    filtered.forEach(p => {
        const tr = document.createElement('tr');
        
        // Stock badges status
        let stockBadge = `<span class="badge badge-ok">${p.stock}</span>`;
        if (p.stock === 0) {
            stockBadge = `<span class="badge badge-out">Out (0)</span>`;
        } else if (p.stock <= 5) {
            stockBadge = `<span class="badge badge-low">Low (${p.stock})</span>`;
        }
        
        tr.innerHTML = `
            <td><code style="font-size:0.85rem; font-weight:700;">${p.sku || "N/A"}</code></td>
            <td><strong>${p.name}</strong></td>
            <td><span class="card-category-tag">${p.category}</span></td>
            <td><strong>${formatPrice(p.price)}</strong></td>
            <td>${stockBadge}</td>
            <td class="actions-td-wrapper">
                <button onclick="editProduct('${p.id}')" class="btn btn-primary" style="padding: 0.35rem 0.6rem; font-size:0.8rem;">Edit</button>
                <button onclick="deleteProduct('${p.id}')" class="btn btn-danger" style="padding: 0.35rem 0.6rem; font-size:0.8rem;">X</button>
            </td>
        `;
        inventoryTableBody.appendChild(tr);
    });
}

function handleProductFormSubmit(e) {
    e.preventDefault();
    
    const id = productIdInput.value ? productIdInput.value : Date.now().toString();
    const name = productNameInput.value.trim();
    const category = productCategorySelect.value;
    const price = parseFloat(productPriceInput.value);
    const stock = parseInt(productStockInput.value);
    const image = productImageInput.value.trim();
    
    let sku = productSkuInput.value.trim();
    if (!sku) {
        sku = generateSKU(name, category);
    }
    
    if (isEditing) {
        // Update edit item
        inventory = inventory.map(item => String(item.id) === String(id) ? { id, name, sku, category, price, stock, image } : item);
        isEditing = false;
        currentEditId = null;
        formHeading.innerHTML = `<span class="form-icon">➕</span> Add Product Record`;
        submitBtn.textContent = "Add Product";
        cancelBtn.classList.add('hidden');
    } else {
        // check duplicate SKU if SKU specified
        if (sku) {
            const isDupSku = inventory.some(item => item.sku.toLowerCase() === sku.toLowerCase());
            if (isDupSku) {
                alert(`Warning: A product with SKU "${sku}" already exists. Auto generating unique sku.`);
                sku = generateSKU(name, category);
            }
        }
        inventory.push({ id, name, sku, category, price, stock, image });
    }
    
    localStorage.setItem('store_inventory', JSON.stringify(inventory));
    clearProductForm();
    renderInventoryTable();
}

function editProduct(productId) {
    const item = inventory.find(p => String(p.id) === String(productId));
    if (!item) return;
    
    productIdInput.value = item.id;
    productNameInput.value = item.name;
    productSkuInput.value = item.sku || '';
    productCategorySelect.value = item.category;
    productPriceInput.value = item.price;
    productStockInput.value = item.stock;
    productImageInput.value = item.image || '';
    
    isEditing = true;
    currentEditId = productId;
    
    formHeading.innerHTML = `<span class="form-icon">✏️</span> Edit Product Details`;
    submitBtn.textContent = "Save Changes";
    cancelBtn.classList.remove('hidden');
    
    // Focus Name
    productNameInput.focus();
}

function deleteProduct(productId) {
    const item = inventory.find(p => String(p.id) === String(productId));
    if (!item) return;
    
    if (confirm(`Are you sure you want to delete product "${item.name}"? This will delete its records permanently.`)) {
        inventory = inventory.filter(p => String(p.id) !== String(productId));
        localStorage.setItem('store_inventory', JSON.stringify(inventory));
        renderInventoryTable();
    }
}

function clearProductForm() {
    productForm.reset();
    productIdInput.value = '';
    productImageInput.value = '';
    isEditing = false;
    currentEditId = null;
    formHeading.innerHTML = `<span class="form-icon">➕</span> Add Product Record`;
    submitBtn.textContent = "Add Product";
    cancelBtn.classList.add('hidden');
}


// -------------------------------------------------------------
// 4. TRANSACTIONS LEDGER LOG
// -------------------------------------------------------------
function renderTransactionsLog() {
    const query = transactionSearchInput.value.toLowerCase().trim();
    transactionsTableBody.innerHTML = '';
    
    const filtered = transactions.filter(t => {
        return String(t.id).toLowerCase().includes(query);
    });
    
    if (filtered.length === 0) {
        transactionsTableBody.innerHTML = `<tr><td colspan="7" class="empty-state">No transaction invoices recorded.</td></tr>`;
        return;
    }
    
    // Sort transactions reverse chronological (newest first)
    const sorted = [...filtered].reverse();
    
    sorted.forEach(t => {
        const itemsList = t.items.map(i => `${i.name} (${i.qty})`).join(', ');
        const dateStr = new Date(t.date).toLocaleString('en-US', {
            year: 'numeric', month: 'short', day: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: true
        });
        
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><code style="font-weight:700;">#${t.id}</code></td>
            <td style="font-size:0.85rem; color:var(--text-muted);">${dateStr}</td>
            <td style="max-width:250px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${itemsList}">${itemsList}</td>
            <td><strong>${formatPrice(t.total)}</strong></td>
            <td>${formatPrice(t.cashReceived)}</td>
            <td>${formatPrice(t.changeDue)}</td>
            <td class="actions-td-wrapper">
                <button onclick="reprintReceipt('${t.id}')" class="btn btn-primary" style="padding: 0.35rem 0.6rem; font-size:0.8rem;" title="View and Reprint Receipt">📄 View</button>
            </td>
        `;
        transactionsTableBody.appendChild(tr);
    });
}

function reprintReceipt(txId) {
    const tx = transactions.find(t => String(t.id) === String(txId));
    if (!tx) {
        alert("Receipt details could not be found!");
        return;
    }
    compileReceiptModal(tx);
}


// -------------------------------------------------------------
// EXECUTE INITIALIZATION
// -------------------------------------------------------------
init();