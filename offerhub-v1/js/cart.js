async function loadCart() {
    const cartContainer = document.getElementById('cartContainer');
    
    if (!currentUser) {
        cartContainer.innerHTML = `
            <div style="text-align: center; padding: 50px;">
                <i class="fas fa-shopping-cart" style="font-size: 80px; color: var(--text-light); margin-bottom: 20px;"></i>
                <h2>Please Login to View Cart</h2>
                <p style="color: var(--text-light); margin: 20px 0;">You need to be logged in to view your shopping cart.</p>
                <a href="login.html" class="btn-primary">Login</a>
            </div>
        `;
        return;
    }
    
    try {
        const { data: cartItems, error } = await supabaseClient
            .from('cart')
            .select(`
                *,
                offers (
                    *,
                    vendors (
                        shop_name,
                        shop_address
                    )
                )
            `)
            .eq('user_id', currentUser.id);
        
        if (error) throw error;
        
        if (cartItems.length === 0) {
            cartContainer.innerHTML = `
                <div style="text-align: center; padding: 50px;">
                    <i class="fas fa-shopping-cart" style="font-size: 80px; color: var(--text-light); margin-bottom: 20px;"></i>
                    <h2>Your Cart is Empty</h2>
                    <p style="color: var(--text-light); margin: 20px 0;">Add some amazing offers to your cart!</p>
                    <a href="offers.html" class="btn-primary">Browse Offers</a>
                </div>
            `;
            return;
        }
        
        let subtotal = 0;
        let totalSavings = 0;
        
        const cartHTML = `
            <h2 style="margin-bottom: 30px;"><i class="fas fa-shopping-cart"></i> My Shopping Cart (${cartItems.length} items)</h2>
            <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 30px;">
                <div>
                    ${cartItems.map(item => {
                        const itemTotal = item.offers.discount_price * item.quantity;
                        const itemSavings = (item.offers.original_price - item.offers.discount_price) * item.quantity;
                        subtotal += itemTotal;
                        totalSavings += itemSavings;
                        
                        return `
                            <div style="background: white; padding: 20px; margin-bottom: 15px; border-radius: 4px; display: flex; gap: 20px;">
                                <img src="${item.offers.image_url || 'https://via.placeholder.com/150'}" 
                                     style="width: 150px; height: 150px; object-fit: cover; border-radius: 4px;">
                                <div style="flex: 1;">
                                    <h3 style="margin-bottom: 10px; font-size: 18px;">${item.offers.title}</h3>
                                    <p style="color: var(--text-light); margin-bottom: 10px; display: flex; align-items: center; gap: 5px;">
                                        <i class="fas fa-store"></i> ${item.offers.vendors.shop_name}
                                    </p>
                                    <div style="margin-bottom: 15px;">
                                        <span style="font-size: 24px; font-weight: 600; margin-right: 10px;">₹${item.offers.discount_price}</span>
                                        <span style="color: var(--text-light); text-decoration: line-through;">₹${item.offers.original_price}</span>
                                        <span style="color: var(--success); margin-left: 10px; font-weight: 600;">
                                            Save ₹${(item.offers.original_price - item.offers.discount_price).toFixed(2)}
                                        </span>
                                    </div>
                                    <div style="display: flex; align-items: center; gap: 20px;">
                                        <div style="display: flex; align-items: center; gap: 10px; border: 1px solid var(--border-color); padding: 5px; border-radius: 2px;">
                                            <button onclick="updateQuantity('${item.id}', ${item.quantity - 1})" 
                                                    style="background: var(--bg-light); border: none; width: 30px; height: 30px; cursor: pointer; font-weight: 600;">-</button>
                                            <span style="font-weight: 600; min-width: 30px; text-align: center;">${item.quantity}</span>
                                            <button onclick="updateQuantity('${item.id}', ${item.quantity + 1})" 
                                                    style="background: var(--bg-light); border: none; width: 30px; height: 30px; cursor: pointer; font-weight: 600;">+</button>
                                        </div>
                                        <button onclick="removeFromCart('${item.id}')" 
                                                style="color: var(--danger); background: none; border: none; cursor: pointer; font-weight: 600;">
                                            <i class="fas fa-trash"></i> Remove
                                        </button>
                                    </div>
                                </div>
                                <div style="text-align: right;">
                                    <div style="font-size: 20px; font-weight: 600;">₹${itemTotal.toFixed(2)}</div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
                
                <div>
                    <div style="background: white; padding: 25px; border-radius: 4px; position: sticky; top: 80px;">
                        <h3 style="margin-bottom: 20px; font-size: 20px;">Price Details</h3>
                        <div style="border-top: 1px solid var(--border-color); padding-top: 15px;">
                            <div style="display: flex; justify-content: space-between; margin-bottom: 15px;">
                                <span>Price (${cartItems.length} items)</span>
                                <span>₹${(subtotal + totalSavings).toFixed(2)}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; margin-bottom: 15px; color: var(--success);">
                                <span>Discount</span>
                                <span>- ₹${totalSavings.toFixed(2)}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; margin-bottom: 15px;">
                                <span>Delivery Charges</span>
                                <span style="color: var(--success);">FREE</span>
                            </div>
                            <div style="border-top: 2px solid var(--border-color); padding-top: 15px; margin-top: 15px;">
                                <div style="display: flex; justify-content: space-between; font-size: 20px; font-weight: 600; margin-bottom: 20px;">
                                    <span>Total Amount</span>
                                    <span>₹${subtotal.toFixed(2)}</span>
                                </div>
                                <div style="color: var(--success); font-weight: 600; margin-bottom: 20px;">
                                    You will save ₹${totalSavings.toFixed(2)} on this order
                                </div>
                            </div>
                        </div>
                        <button onclick="placeOrder()" 
                                style="width: 100%; padding: 15px; background: var(--secondary-color); color: white; border: none; border-radius: 2px; font-size: 16px; font-weight: 600; cursor: pointer;">
                            PLACE ORDER
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        cartContainer.innerHTML = cartHTML;
        
    } catch (error) {
        console.error('Error loading cart:', error);
        cartContainer.innerHTML = '<p>Error loading cart. Please try again.</p>';
    }
}

async function updateQuantity(cartItemId, newQuantity) {
    if (newQuantity < 1) return;
    
    try {
        const { error } = await supabaseClient
            .from('cart')
            .update({ quantity: newQuantity })
            .eq('id', cartItemId);
        
        if (error) throw error;
        
        await loadCart();
        await updateCartBadge();
    } catch (error) {
        console.error('Error updating quantity:', error);
        alert('Error updating quantity. Please try again.');
    }
}

async function removeFromCart(cartItemId) {
    if (!confirm('Remove this item from cart?')) return;
    
    try {
        const { error } = await supabaseClient
            .from('cart')
            .delete()
            .eq('id', cartItemId);
        
        if (error) throw error;
        
        await loadCart();
        await updateCartBadge();
    } catch (error) {
        console.error('Error removing item:', error);
        alert('Error removing item. Please try again.');
    }
}

async function placeOrder() {
    if (!currentUser) {
        alert('Please login to place order');
        return;
    }
    
    try {
        // Get cart items
        const { data: cartItems, error: cartError } = await supabaseClient
            .from('cart')
            .select(`
                *,
                offers (
                    vendor_id,
                    discount_price
                )
            `)
            .eq('user_id', currentUser.id);
        
        if (cartError) throw cartError;
        
        if (cartItems.length === 0) {
            alert('Your cart is empty');
            return;
        }
        
        // Calculate total
        const totalAmount = cartItems.reduce((sum, item) => 
            sum + (item.offers.discount_price * item.quantity), 0
        );
        
        // Group by vendor
        const vendorGroups = {};
        cartItems.forEach(item => {
            const vendorId = item.offers.vendor_id;
            if (!vendorGroups[vendorId]) {
                vendorGroups[vendorId] = [];
            }
            vendorGroups[vendorId].push(item);
        });
        
        // Create orders for each vendor
        for (const vendorId in vendorGroups) {
            const items = vendorGroups[vendorId];
            const vendorTotal = items.reduce((sum, item) => 
                sum + (item.offers.discount_price * item.quantity), 0
            );
            
            // Create order
            const { data: order, error: orderError } = await supabaseClient
                .from('orders')
                .insert({
                    user_id: currentUser.id,
                    vendor_id: vendorId,
                    total_amount: vendorTotal,
                    status: 'pending'
                })
                .select()
                .single();
            
            if (orderError) throw orderError;
            
            // Create order items
            const orderItems = items.map(item => ({
                order_id: order.id,
                offer_id: item.offer_id,
                quantity: item.quantity,
                price: item.offers.discount_price
            }));
            
            const { error: itemsError } = await supabaseClient
                .from('order_items')
                .insert(orderItems);
            
            if (itemsError) throw itemsError;
        }
        
        // Clear cart
        const { error: clearError } = await supabaseClient
            .from('cart')
            .delete()
            .eq('user_id', currentUser.id);
        
        if (clearError) throw clearError;
        
        alert('Order placed successfully! Visit shops to collect your items.');
        window.location.href = 'profile.html';
        
    } catch (error) {
        console.error('Error placing order:', error);
        alert('Error placing order. Please try again.');
    }
}

// Initialize cart on page load
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        loadCart();
    }, 500);
});
