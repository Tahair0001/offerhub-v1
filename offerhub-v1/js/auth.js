// Authentication State Management
let currentUser = null;

// Check authentication status on page load
async function checkAuth() {
    try {
        const { data: { session }, error } = await window.supabaseClient.auth.getSession();
        
        if (error) throw error;
        
        if (session) {
            currentUser = session.user;
            window.currentUser = currentUser; // Make it globally available
            await updateUIForAuthenticatedUser();
        } else {
            updateUIForUnauthenticatedUser();
        }
        
        return session;
    } catch (error) {
        console.error('Auth check error:', error);
        updateUIForUnauthenticatedUser();
        return null;
    }
}

// Update UI for authenticated user
async function updateUIForAuthenticatedUser() {
    const loginBtn = document.getElementById('loginBtn');
    const userProfile = document.getElementById('userProfile');
    const userName = document.getElementById('userName');
    const logoutBtn = document.getElementById('logoutBtn');
    const vendorLink = document.querySelector('.vendor-link');
    
    if (loginBtn) loginBtn.style.display = 'none';
    if (userProfile) userProfile.style.display = 'flex';
    if (logoutBtn) logoutBtn.style.display = 'block';
    
    // Get user profile
    try {
        const { data: profile } = await window.supabaseClient
            .from('profiles')
            .select('full_name, role')
            .eq('id', currentUser.id)
            .single();
        
        if (profile) {
            if (userName) userName.textContent = profile.full_name || 'User';
            
            // Show vendor link if user is vendor
            if (profile.role === 'vendor' || profile.role === 'admin') {
                if (vendorLink) vendorLink.style.display = 'flex';
            }
        }
    } catch (error) {
        console.error('Error fetching profile:', error);
    }
    
    // Update cart badge
    await updateCartBadge();
}

// Update UI for unauthenticated user
function updateUIForUnauthenticatedUser() {
    const loginBtn = document.getElementById('loginBtn');
    const userProfile = document.getElementById('userProfile');
    const logoutBtn = document.getElementById('logoutBtn');
    const vendorLink = document.querySelector('.vendor-link');
    
    if (loginBtn) loginBtn.style.display = 'flex';
    if (userProfile) userProfile.style.display = 'none';
    if (logoutBtn) logoutBtn.style.display = 'none';
    if (vendorLink) vendorLink.style.display = 'none';
}

// Update cart badge
async function updateCartBadge() {
    if (!currentUser) return;
    
    try {
        const { data, error } = await window.supabaseClient
            .from('cart')
            .select('quantity')
            .eq('user_id', currentUser.id);
        
        if (error) throw error;
        
        const totalItems = data.reduce((sum, item) => sum + item.quantity, 0);
        const cartBadge = document.getElementById('cartBadge');
        if (cartBadge) {
            cartBadge.textContent = totalItems;
        }
    } catch (error) {
        console.error('Error updating cart badge:', error);
    }
}

// Logout function
async function logout() {
    try {
        const { error } = await window.supabaseClient.auth.signOut();
        if (error) throw error;
        
        currentUser = null;
        window.currentUser = null;
        window.location.href = 'index.html';
    } catch (error) {
        console.error('Logout error:', error);
        alert('Error logging out. Please try again.');
    }
}

// Setup logout button
document.addEventListener('DOMContentLoaded', () => {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }
    
    // Check auth with a small delay to ensure Supabase is loaded
    setTimeout(() => {
        checkAuth();
    }, 100);
});

// Listen for auth state changes
window.supabaseClient.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN') {
        currentUser = session.user;
        window.currentUser = currentUser;
        updateUIForAuthenticatedUser();
    } else if (event === 'SIGNED_OUT') {
        currentUser = null;
        window.currentUser = null;
        updateUIForUnauthenticatedUser();
    }
});
