let vendorData = null;
let vendorId = null;

// Check if user is vendor - IMPROVED VERSION
async function checkVendorAccess() {
    // First check if supabase is available
    if (!window.supabaseClient) {
        console.error('Supabase client not loaded');
        window.location.href = 'login.html';
        return false;
    }
    
    // Get current session
    try {
        const { data: { session }, error } = await window.supabaseClient.auth.getSession();
        
        if (error) throw error;
        
        if (!session || !session.user) {
            alert('Please login first');
            window.location.href = 'login.html';
            return false;
        }
        
        // Set current user
        window.currentUser = session.user;
        
        // Get user profile
        const { data: profile, error: profileError } = await window.supabaseClient
            .from('profiles')
            .select('role, full_name')
            .eq('id', session.user.id)
            .single();
        
        if (profileError) throw profileError;
        
        if (profile && (profile.role === 'vendor' || profile.role === 'admin')) {
            const userNameEl = document.getElementById('userName');
            if (userNameEl) {
                userNameEl.textContent = profile.full_name || 'Vendor';
            }
            return true;
        } else {
            alert('Access denied. This page is for vendors only. Please register as a vendor.');
            window.location.href = 'signup.html';
            return false;
        }
    } catch (error) {
        console.error('Error checking vendor access:', error);
        alert('Error checking access. Please try logging in again.');
        window.location.href = 'login.html';
        return false;
    }
}

// Load vendor data
async function loadVendorData() {
    if (!window.currentUser) return null;
    
    try {
        const { data, error } = await window.supabaseClient
            .from('vendors')
            .select('*')
            .eq('user_id', window.currentUser.id)
            .single();
        
        if (error && error.code !== 'PGRST116') throw error;
        
        vendorData = data;
        vendorId = data?.id;
        
        return data;
    } catch (error) {
        console.error('Error loading vendor data:', error);
        return null;
    }
}

// Rest of your vendor.js code remains the same...
// (Keep all other functions as they are)


// Show section
function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.dashboard-section').forEach(section => {
        section.style.display = 'none';
    });
    
    // Remove active class from all nav items
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Show selected section
    const selectedSection = document.getElementById(sectionName);
    if (selectedSection) {
        selectedSection.style.display = 'block';
    }
    
    // Add active class to clicked nav item
    if (event && event.target) {
        const navItem = event.target.closest('.nav-item');
        if (navItem) {
            navItem.classList.add('active');
        }
    }
    
    // Load section content
    switch(sectionName) {
        case 'overview':
            loadOverview();
            break;
        case 'shop-profile':
            loadShopProfile();
            break;
        case 'offers':
            loadOffers();
            break;
        case 'add-offer':
            loadAddOfferForm();
            break;
        case 'orders':
            loadOrders();
            break;
    }
}

// Load Overview
async function loadOverview() {
    const statsCards = document.getElementById('statsCards');
    const recentActivity = document.getElementById('recentActivity');
    
    if (!vendorId) {
        statsCards.innerHTML = `
            <div class="alert alert-info">
                <i class="fas fa-info-circle"></i>
                Please complete your shop profile first to start listing offers.
            </div>
        `;
        return;
    }
    
    try {
        // Get stats
        const { data: offers } = await window.supabaseClient
            .from('offers')
            .select('*')
            .eq('vendor_id', vendorId);
        
        const { data: orders } = await window.supabaseClient
            .from('orders')
            .select('*')
            .eq('vendor_id', vendorId);
        
        const totalOffers = offers?.length || 0;
        const activeOffers = offers?.filter(o => o.is_active).length || 0;
        const totalOrders = orders?.length || 0;
        const pendingOrders = orders?.filter(o => o.status === 'pending').length || 0;
        
        statsCards.innerHTML = `
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-tags"></i></div>
                    <div class="stat-value">${totalOffers}</div>
                    <div class="stat-label">Total Offers</div>
                </div>
                <div class="stat-card success">
                    <div class="stat-icon"><i class="fas fa-check-circle"></i></div>
                    <div class="stat-value">${activeOffers}</div>
                    <div class="stat-label">Active Offers</div>
                </div>
                <div class="stat-card secondary">
                    <div class="stat-icon"><i class="fas fa-shopping-bag"></i></div>
                    <div class="stat-value">${totalOrders}</div>
                    <div class="stat-label">Total Orders</div>
                </div>
                <div class="stat-card info">
                    <div class="stat-icon"><i class="fas fa-clock"></i></div>
                    <div class="stat-value">${pendingOrders}</div>
                    <div class="stat-label">Pending Orders</div>
                </div>
            </div>
        `;
        
        // Recent offers
        recentActivity.innerHTML = `
            <h3 style="margin-bottom: 20px;">Recent Offers</h3>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Offer Title</th>
                        <th>Price</th>
                        <th>Discount</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${offers && offers.length > 0 ? offers.slice(0, 5).map(offer => `
                        <tr>
                            <td>${offer.title}</td>
                            <td>₹${offer.discount_price}</td>
                            <td>${offer.discount_percentage}% off</td>
                            <td><span class="status-badge ${offer.is_active ? 'active' : 'inactive'}">${offer.is_active ? 'Active' : 'Inactive'}</span></td>
                        </tr>
                    `).join('') : '<tr><td colspan="4" style="text-align: center;">No offers yet</td></tr>'}
                </tbody>
            </table>
        `;
        
    } catch (error) {
        console.error('Error loading overview:', error);
        statsCards.innerHTML = '<div class="alert alert-error">Error loading overview data</div>';
    }
}

// Load Shop Profile
// Load Shop Profile
async function loadShopProfile() {
    const content = document.getElementById('shopProfileContent');
    
    const vendor = await loadVendorData();
    
    if (vendor) {
        content.innerHTML = `
            <form id="shopProfileForm" class="form-container">
                <div class="form-row">
                    <div class="form-group">
                        <label>Shop Name *</label>
                        <input type="text" id="shopName" value="${vendor.shop_name || ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Phone Number</label>
                        <input type="tel" id="shopPhone" value="${vendor.shop_phone || ''}">
                    </div>
                </div>
                
                <div class="form-group">
                    <label>Shop Description</label>
                    <textarea id="shopDescription">${vendor.shop_description || ''}</textarea>
                </div>
                
                <div class="form-group">
                    <label>Shop Address *</label>
                    <input type="text" id="shopAddress" value="${vendor.shop_address || ''}" required>
                </div>
                
                <div class="form-group">
                    <label>Store Location (Google Maps URL)</label>
                    <input type="url" id="locationUrl" value="${vendor.location_url || ''}" 
                           placeholder="https://maps.app.goo.gl/xxxxx or https://goo.gl/maps/xxxxx">
                    <small style="color: var(--text-light); display: block; margin-top: 5px;">
                        <i class="fas fa-info-circle"></i> 
                        Open Google Maps → Find your shop → Click Share → Copy link
                    </small>
                </div>
                
                <div class="form-group">
                    <label>GSTIN (Optional)</label>
                    <input type="text" id="gstin" value="${vendor.gstin || ''}">
                </div>
                
                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i> Update Profile
                    </button>
                </div>
            </form>
        `;
    } else {
        content.innerHTML = `
            <form id="shopProfileForm" class="form-container">
                <div class="alert alert-info">
                    <i class="fas fa-info-circle"></i>
                    Create your shop profile to start listing offers on OfferHub
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label>Shop Name *</label>
                        <input type="text" id="shopName" required placeholder="e.g., Ram Electronics">
                    </div>
                    <div class="form-group">
                        <label>Phone Number</label>
                        <input type="tel" id="shopPhone" placeholder="e.g., +91 98765 43210">
                    </div>
                </div>
                
                <div class="form-group">
                    <label>Shop Description</label>
                    <textarea id="shopDescription" placeholder="Tell customers about your shop"></textarea>
                </div>
                
                <div class="form-group">
                    <label>Shop Address *</label>
                    <input type="text" id="shopAddress" required placeholder="Full address of your shop">
                </div>
                
                <div class="form-group">
                    <label>Store Location (Google Maps URL)</label>
                    <input type="url" id="locationUrl" placeholder="https://maps.app.goo.gl/xxxxx">
                    <small style="color: var(--text-light); display: block; margin-top: 5px;">
                        <i class="fas fa-info-circle"></i> 
                        <strong>How to get your location URL:</strong><br>
                        1. Open Google Maps on your phone or computer<br>
                        2. Search for your shop or drop a pin at your location<br>
                        3. Click "Share" button<br>
                        4. Copy the link and paste it here
                    </small>
                </div>
                
                <div class="form-group">
                    <label>GSTIN (Optional)</label>
                    <input type="text" id="gstin" placeholder="GST Identification Number">
                </div>
                
                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-plus-circle"></i> Create Shop Profile
                    </button>
                </div>
            </form>
        `;
    }
    
    document.getElementById('shopProfileForm').addEventListener('submit', saveShopProfile);
}


// Save Shop Profile
// Save Shop Profile
async function saveShopProfile(e) {
    e.preventDefault();
    
    const shopData = {
        user_id: window.currentUser.id,
        shop_name: document.getElementById('shopName').value.trim(),
        shop_phone: document.getElementById('shopPhone').value.trim(),
        shop_description: document.getElementById('shopDescription').value.trim(),
        shop_address: document.getElementById('shopAddress').value.trim(),
        location_url: document.getElementById('locationUrl').value.trim() || null,
        gstin: document.getElementById('gstin').value.trim()
    };
    
    try {
        if (vendorId) {
            // Update existing
            const { error } = await window.supabaseClient
                .from('vendors')
                .update(shopData)
                .eq('id', vendorId);
            
            if (error) throw error;
            alert('Shop profile updated successfully!');
        } else {
            // Create new
            const { data, error } = await window.supabaseClient
                .from('vendors')
                .insert(shopData)
                .select()
                .single();
            
            if (error) throw error;
            
            vendorId = data.id;
            vendorData = data;
            alert('Shop profile created successfully!');
        }
        
        await loadVendorData();
        showSection('overview');
        
    } catch (error) {
        console.error('Error saving shop profile:', error);
        alert('Error saving shop profile: ' + error.message);
    }
}


// Load Offers
async function loadOffers() {
    const content = document.getElementById('offersContent');
    
    if (!vendorId) {
        content.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-store"></i>
                <h3>Create Your Shop Profile First</h3>
                <p>You need to set up your shop profile before you can add offers.</p>
            </div>
        `;
        return;
    }
    
    try {
        const { data: offers, error } = await window.supabaseClient
            .from('offers')
            .select('*')
            .eq('vendor_id', vendorId)
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        if (!offers || offers.length === 0) {
            content.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-tags"></i>
                    <h3>No Offers Yet</h3>
                    <p>Start adding offers to attract customers!</p>
                    <button class="btn btn-primary" onclick="showSection('add-offer')" style="margin-top: 20px;">
                        <i class="fas fa-plus"></i> Add Your First Offer
                    </button>
                </div>
            `;
            return;
        }
        
        content.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Image</th>
                        <th>Title</th>
                        <th>Original Price</th>
                        <th>Discount Price</th>
                        <th>Discount %</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${offers.map(offer => `
                        <tr>
                            <td>
                                <img src="${offer.image_url || 'https://via.placeholder.com/60'}" 
                                     style="width: 60px; height: 60px; object-fit: cover; border-radius: 4px;">
                            </td>
                            <td>${offer.title}</td>
                            <td>₹${offer.original_price}</td>
                            <td>₹${offer.discount_price}</td>
                            <td>${offer.discount_percentage}%</td>
                            <td>
                                <span class="status-badge ${offer.is_active ? 'active' : 'inactive'}">
                                    ${offer.is_active ? 'Active' : 'Inactive'}
                                </span>
                            </td>
                            <td>
                                <div class="table-actions">
                                    <button class="btn-icon" onclick="toggleOfferStatus('${offer.id}', ${!offer.is_active})" 
                                            title="${offer.is_active ? 'Deactivate' : 'Activate'}">
                                        <i class="fas fa-${offer.is_active ? 'eye-slash' : 'eye'}"></i>
                                    </button>
                                    <button class="btn-icon danger" onclick="deleteOffer('${offer.id}')" title="Delete">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        
    } catch (error) {
        console.error('Error loading offers:', error);
        content.innerHTML = '<p>Error loading offers</p>';
    }
}

// Load Add Offer Form
async function loadAddOfferForm() {
    const content = document.getElementById('addOfferContent');
    
    if (!vendorId) {
        content.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-store"></i>
                <h3>Create Your Shop Profile First</h3>
                <p>You need to set up your shop profile before you can add offers.</p>
            </div>
        `;
        return;
    }
    
    try {
        const { data: categories } = await window.supabaseClient
            .from('categories')
            .select('*')
            .order('name');
        
        content.innerHTML = `
            <form id="addOfferForm" class="form-container">
                <div class="form-group">
                    <label>Offer Title *</label>
                    <input type="text" id="offerTitle" required placeholder="e.g., iPhone 15 Pro Max">
                </div>
                
                <div class="form-group">
                    <label>Description</label>
                    <textarea id="offerDescription" placeholder="Describe the offer details"></textarea>
                </div>
                
                <div class="form-group">
                    <label>Category *</label>
                    <select id="offerCategory" required>
                        <option value="">Select Category</option>
                        ${categories.map(cat => `<option value="${cat.id}">${cat.name}</option>`).join('')}
                    </select>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label>Original Price (₹) *</label>
                        <input type="number" id="originalPrice" required min="0" step="0.01">
                    </div>
                    <div class="form-group">
                        <label>Discount Price (₹) *</label>
                        <input type="number" id="discountPrice" required min="0" step="0.01">
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label>Stock Quantity</label>
                        <input type="number" id="stockQuantity" min="0" value="10">
                    </div>
                    <div class="form-group">
                        <label>Valid Until</label>
                        <input type="date" id="validUntil">
                    </div>
                </div>
                
                <div class="form-group">
                    <label>Image URL</label>
                    <input type="url" id="imageUrl" placeholder="https://example.com/image.jpg">
                    <small style="color: var(--text-light);">Enter a direct image URL</small>
                </div>
                
                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-plus-circle"></i> Add Offer
                    </button>
                    <button type="reset" class="btn btn-secondary">
                        <i class="fas fa-redo"></i> Reset
                    </button>
                </div>
            </form>
        `;
        
        document.getElementById('addOfferForm').addEventListener('submit', saveOffer);
        
    } catch (error) {
        console.error('Error loading form:', error);
    }
}

// Save Offer
async function saveOffer(e) {
    e.preventDefault();
    
    const originalPrice = parseFloat(document.getElementById('originalPrice').value);
    const discountPrice = parseFloat(document.getElementById('discountPrice').value);
    
    if (discountPrice >= originalPrice) {
        alert('Discount price must be less than original price!');
        return;
    }
    
    const discountPercent = Math.round(((originalPrice - discountPrice) / originalPrice) * 100);
    
    const offerData = {
        vendor_id: vendorId,
        category_id: document.getElementById('offerCategory').value,
        title: document.getElementById('offerTitle').value.trim(),
        description: document.getElementById('offerDescription').value.trim(),
        original_price: originalPrice,
        discount_price: discountPrice,
        discount_percentage: discountPercent,
        stock_quantity: document.getElementById('stockQuantity').value || 0,
        valid_until: document.getElementById('validUntil').value || null,
        image_url: document.getElementById('imageUrl').value.trim() || null,
        is_active: true
    };
    
    try {
        const { error } = await window.supabaseClient
            .from('offers')
            .insert(offerData);
        
        if (error) throw error;
        
        alert('Offer added successfully!');
        document.getElementById('addOfferForm').reset();
        showSection('offers');
        
    } catch (error) {
        console.error('Error saving offer:', error);
        alert('Error saving offer: ' + error.message);
    }
}

// Toggle Offer Status
async function toggleOfferStatus(offerId, newStatus) {
    try {
        const { error } = await window.supabaseClient
            .from('offers')
            .update({ is_active: newStatus })
            .eq('id', offerId);
        
        if (error) throw error;
        
        loadOffers();
    } catch (error) {
        console.error('Error toggling status:', error);
        alert('Error updating offer status');
    }
}

// Delete Offer
async function deleteOffer(offerId) {
    if (!confirm('Are you sure you want to delete this offer?')) return;
    
    try {
        const { error } = await window.supabaseClient
            .from('offers')
            .delete()
            .eq('id', offerId);
        
        if (error) throw error;
        
        alert('Offer deleted successfully!');
        loadOffers();
    } catch (error) {
        console.error('Error deleting offer:', error);
        alert('Error deleting offer');
    }
}

// Load Orders
async function loadOrders() {
    const content = document.getElementById('ordersContent');
    
    if (!vendorId) {
        content.innerHTML = '<div class="empty-state"><p>No shop profile found</p></div>';
        return;
    }
    
    try {
        const { data: orders, error } = await window.supabaseClient
            .from('orders')
            .select(`
                *,
                profiles:user_id (full_name, email, phone),
                order_items (
                    *,
                    offers (title, image_url)
                )
            `)
            .eq('vendor_id', vendorId)
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        if (!orders || orders.length === 0) {
            content.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-shopping-bag"></i>
                    <h3>No Orders Yet</h3>
                    <p>Orders from customers will appear here.</p>
                </div>
            `;
            return;
        }
        
        content.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Items</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Date</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    ${orders.map(order => `
                        <tr>
                            <td>#${order.id.substring(0, 8)}</td>
                            <td>${order.profiles.full_name}<br><small>${order.profiles.email}</small></td>
                            <td>${order.order_items.length} items</td>
                            <td>₹${order.total_amount}</td>
                            <td><span class="status-badge ${order.status}">${order.status}</span></td>
                            <td>${new Date(order.created_at).toLocaleDateString()}</td>
                            <td>
                                <select onchange="updateOrderStatus('${order.id}', this.value)" 
                                        style="padding: 5px; border: 1px solid var(--border-color); border-radius: 2px;">
                                    <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Pending</option>
                                    <option value="confirmed" ${order.status === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                                    <option value="completed" ${order.status === 'completed' ? 'selected' : ''}>Completed</option>
                                    <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                                </select>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        
    } catch (error) {
        console.error('Error loading orders:', error);
        content.innerHTML = '<p>Error loading orders</p>';
    }
}

// Update Order Status
async function updateOrderStatus(orderId, newStatus) {
    try {
        const { error } = await window.supabaseClient
            .from('orders')
            .update({ status: newStatus })
            .eq('id', orderId);
        
        if (error) throw error;
        
        alert('Order status updated!');
    } catch (error) {
        console.error('Error updating order:', error);
        alert('Error updating order status');
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    // Small delay to ensure auth is loaded
    setTimeout(async () => {
        const hasAccess = await checkVendorAccess();
        if (hasAccess) {
            await loadVendorData();
            loadOverview();
        }
    }, 500);
});
