// Dashboard functionality

document.addEventListener('DOMContentLoaded', async function() {
    currentUser = await getCurrentUser();
    if (currentUser) {
        await showUserName(); // Add this line
        loadDashboardData();
    }
});

// Fetch and display the user's name in the dashboard header
async function showUserName() {
    try {
        let uid = currentUser && currentUser.uid ? currentUser.uid : localStorage.getItem('uid');
        if (!uid) return;
        const snapshot = await db.ref('users/' + uid).once('value');
        const userData = snapshot.val();
        if (userData && userData.name) {
            const userNameElement = document.getElementById('userName');
            if (userNameElement) {
                userNameElement.textContent = userData.name;
            }
        }
    } catch (error) {
        // Fallback to default if error
        const userNameElement = document.getElementById('userName');
        if (userNameElement) {
            userNameElement.textContent = 'User';
        }
    }
}

async function loadDashboardData() {
    try {
        // Ensure currentUser is set before querying
        let uid = currentUser && currentUser.uid ? currentUser.uid : localStorage.getItem('uid');
        if (!uid) {
            console.error('User not authenticated');
            return;
        }
        // Only load applications belonging to the current user
        const snapshot = await db.ref('applications').orderByChild('userId').equalTo(uid).once('value');
        const appsObj = snapshot.val() || {};
        const applications = Object.keys(appsObj).map(id => ({
            id,
            ...appsObj[id]
        })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

        updateApplicationStats(applications);
        displayRecentApplications(applications);
        
    } catch (error) {
        // Show a user-friendly error if permission denied
        if (error && error.code === 'PERMISSION_DENIED') {
            alert('You do not have permission to access your applications. Please contact support.');
        }
        console.error('Error loading dashboard data:', error);
    }
}

function updateApplicationStats(applications) {
    const totalApplications = applications.length;
    const approvedApplications = applications.filter(app => app.status === 'approved').length;
    const pendingApplications = applications.filter(app => app.status === 'applied' || app.status === 'verified').length;

    document.getElementById('totalApplications').textContent = totalApplications;
    document.getElementById('approvedApplications').textContent = approvedApplications;
    document.getElementById('pendingApplications').textContent = pendingApplications;
}

function displayRecentApplications(applications) {
    const container = document.getElementById('recentApplications');
    const recentApps = applications.slice(0, 3);

    if (recentApps.length === 0) {
        container.innerHTML = '<p class="no-results">No applications yet. <a href="schemes.html">Apply for a scheme</a> to get started.</p>';
        return;
    }

    container.innerHTML = recentApps.map(app => `
        <div class="recent-app-item">
            <div class="app-info">
                <h4>${app.schemeName}</h4>
                <p class="app-date">Applied: ${new Date(app.createdAt.seconds * 1000).toLocaleDateString()}</p>
            </div>
            <span class="status-badge status-${app.status}">${app.status.charAt(0).toUpperCase() + app.status.slice(1)}</span>
        </div>
    `).join('');
}