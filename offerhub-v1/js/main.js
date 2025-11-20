// Load categories
async function loadCategories() {
    const categoriesGrid = document.getElementById('categoriesGrid');
    if (!categoriesGrid) return;
    
    try {
        const { data: categories, error } = await supabaseClient
            .from('categories')
            .select('*')
            .order('name');
        
        if (error) throw error;
        
        const categoryIcons = {
            'Electronics': 'fa-laptop',
            'Fashion': 'fa-tshirt',
            'Home & Kitchen': 'fa-home',
            'Grocery': 'fa-shopping-basket',
            'Beauty': 'fa-spa',
            'Sports': 'fa-dumbbell',
            'Books': 'fa-book',
            'Toys': 'fa-gamepad'
        };
        
        categoriesGrid.innerHTML = categories.map(category => `
            <div class="category-card" onclick="filterByCategory('${category.id}')">
                <i class="fas ${categoryIcons[category.name] || 'fa-tag'}"></i>
                <h3>${category.name}</h3>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading categories:', error);
        categoriesGrid.innerHTML = '<p>Error loading categories</p>';
    }
}

// Load featured offers
async function loadFeaturedOffers() {
    const featuredOffers = document.getElementById('featuredOffers');
    if (!featuredOffers) return;
    
    featuredOffers.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
    
    try {
        const { data: offers, error } = await supabaseClient
            .from('offers')
            .select(`
                *,
                vendors (
                    shop_name,
                    shop_address,
                    shop_latitude,
                    shop_longitude
                )
            `)
            .eq('is_active', true)
            .gte('valid_until', new Date().toISOString())
            .order('discount_percentage', { ascending: false })
            .limit(8);
        
        if (error) throw error;
        
        if (offers.length === 0) {
            featuredOffers.innerHTML = '<p>No offers available at the moment.</p>';
            return;
        }
        
        featuredOffers.innerHTML = offers.map(offer => createOfferCard(offer)).join('');
    } catch (error) {
        console.error('Error loading offers:', error);
        featuredOffers.innerHTML = '<p>Error loading offers. Please try again later.</p>';
    }
}

// Create offer card HTML
function createOfferCard(offer) {
    const discountPercent = Math.round(
        ((offer.original_price - offer.discount_price) / offer.original_price) * 100
    );
    
    return `
        <div class="offer-card" onclick="viewOfferDetails('${offer.id}')">
            <img src="${offer.image_url || 'https://via.placeholder.com/280x280?text=No+Image'}" 
                 alt="${offer.title}" class="offer-image">
            <div class="offer-content">
                <h3 class="offer-title">${offer.title}</h3>
                <p class="offer-vendor">
                    <i class="fas fa-store"></i> ${offer.vendors.shop_name}
                </p>
                <div class="offer-pricing">
                    <span class="offer-price">₹${offer.discount_price}</span>
                    <span class="offer-original-price">₹${offer.original_price}</span>
                    <span class="offer-discount">${discountPercent}% off</span>
                </div>
                <p class="offer-location">
                    <i class="fas fa-map-marker-alt"></i> ${offer.vendors.shop_address}
                </p>
                <button class="btn-add-cart" onclick="event.stopPropagation(); addToCart('${offer.id}')">
                    <i class="fas fa-shopping-cart"></i> Add to Cart
                </button>
            </div>
        </div>
    `;
}

// View offer details
function viewOfferDetails(offerId) {
    window.location.href = `product-details.html?id=${offerId}`;
}

// Filter by category
function filterByCategory(categoryId) {
    window.location.href = `offers.html?category=${categoryId}`;
}

// Add to cart
async function addToCart(offerId) {
    if (!currentUser) {
        alert('Please login to add items to cart');
        window.location.href = 'login.html';
        return;
    }
    
    try {
        // Check if item already in cart
        const { data: existing } = await supabaseClient
            .from('cart')
            .select('*')
            .eq('user_id', currentUser.id)
            .eq('offer_id', offerId)
            .single();
        
        if (existing) {
            // Update quantity
            const { error } = await supabaseClient
                .from('cart')
                .update({ quantity: existing.quantity + 1 })
                .eq('id', existing.id);
            
            if (error) throw error;
        } else {
            // Insert new item
            const { error } = await supabaseClient
                .from('cart')
                .insert({ 
                    user_id: currentUser.id, 
                    offer_id: offerId,
                    quantity: 1
                });
            
            if (error) throw error;
        }
        
        await updateCartBadge();
        showAlert('Item added to cart!', 'success');
    } catch (error) {
        console.error('Error adding to cart:', error);
        showAlert('Error adding to cart. Please try again.', 'error');
    }
}

// Show alert message
function showAlert(message, type = 'info') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;
    alertDiv.style.position = 'fixed';
    alertDiv.style.top = '80px';
    alertDiv.style.right = '20px';
    alertDiv.style.zIndex = '9999';
    alertDiv.style.minWidth = '250px';
    
    document.body.appendChild(alertDiv);
    
    setTimeout(() => {
        alertDiv.remove();
    }, 3000);
}

// Search functionality
function setupSearch() {
    const searchBtn = document.getElementById('searchBtn');
    const searchInput = document.getElementById('searchInput');
    
    if (searchBtn && searchInput) {
        searchBtn.addEventListener('click', () => {
            const query = searchInput.value.trim();
            if (query) {
                window.location.href = `offers.html?search=${encodeURIComponent(query)}`;
            }
        });
        
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                const query = searchInput.value.trim();
                if (query) {
                    window.location.href = `offers.html?search=${encodeURIComponent(query)}`;
                }
            }
        });
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadCategories();
    loadFeaturedOffers();
    setupSearch();
});
