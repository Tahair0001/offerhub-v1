async function checkAdminAccess() {
    if (!currentUser) {
        window.location.href = 'login.html';
        return false;
    }
    
    const { data: profile } = await supabaseClient
        .from('profiles')
        .select('role')
        .eq('id', currentUser.id)
        .single();
    
    if (profile?.role !== 'admin') {
        alert('Admin access only');
        window.location.href = 'index.html';
        return false;
    }
    return true;
}

function showSection(name) {
    document.querySelectorAll('.admin-section').forEach(s => s.style.display = 'none');
    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
    document.getElementById(name).style.display = 'block';
    event.target.closest('.nav-item').classList.add('active');
    
    if (name === 'dashboard') loadAdminStats();
    if (name === 'vendors') loadVendors();
    if (name === 'users') loadUsers();
    if (name === 'categories') loadCategories();
}

async function loadAdminStats() {
    const { data: users } = await supabaseClient.from('profiles').select('*');
    const { data: vendors } = await supabaseClient.from('vendors').select('*');
    const { data: offers } = await supabaseClient.from('offers').select('*');
    const { data: orders } = await supabaseClient.from('orders').select('*');
    
    document.getElementById('adminStats').innerHTML = `
        <div class="stats-grid">
            <div class="stat-card"><div class="stat-value">${users?.length || 0}</div><div class="stat-label">Total Users</div></div>
            <div class="stat-card secondary"><div class="stat-value">${vendors?.length || 0}</div><div class="stat-label">Total Vendors</div></div>
            <div class="stat-card success"><div class="stat-value">${offers?.length || 0}</div><div class="stat-label">Total Offers</div></div>
            <div class="stat-card info"><div class="stat-value">${orders?.length || 0}</div><div class="stat-label">Total Orders</div></div>
        </div>
    `;
}

async function loadVendors() {
    const { data: vendors } = await supabaseClient.from('vendors').select('*');
    document.getElementById('vendorsContent').innerHTML = `
        <table class="data-table">
            <thead><tr><th>Shop Name</th><th>Address</th><th>Verified</th></tr></thead>
            <tbody>${vendors?.map(v => `<tr><td>${v.shop_name}</td><td>${v.shop_address}</td><td>${v.is_verified ? 'Yes' : 'No'}</td></tr>`).join('') || ''}</tbody>
        </table>
    `;
}

async function loadUsers() {
    const { data: users } = await supabaseClient.from('profiles').select('*');
    document.getElementById('usersContent').innerHTML = `
        <table class="data-table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
            <tbody>${users?.map(u => `<tr><td>${u.full_name || 'N/A'}</td><td>${u.email}</td><td>${u.role}</td></tr>`).join('') || ''}</tbody>
        </table>
    `;
}

async function loadCategories() {
    const { data: categories } = await supabaseClient.from('categories').select('*');
    document.getElementById('categoriesContent').innerHTML = `
        <table class="data-table">
            <thead><tr><th>Name</th><th>Description</th></tr></thead>
            <tbody>${categories?.map(c => `<tr><td>${c.name}</td><td>${c.description || 'N/A'}</td></tr>`).join('') || ''}</tbody>
        </table>
    `;
}

document.addEventListener('DOMContentLoaded', async () => {
    setTimeout(async () => {
        if (await checkAdminAccess()) loadAdminStats();
    }, 500);
});
