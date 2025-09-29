// Officer dashboard functionality
let applications = [];
let schemes = [];
let backendAvailable = false;
let totalUsers = 0; // Track total users

document.addEventListener('DOMContentLoaded', async function() {
    currentUser = await getCurrentUser();
    if (!currentUser) {
        // Try to get UID from localStorage for fallback
        const storedUid = localStorage.getItem('uid');
        if (storedUid) {
            try {
                const snapshot = await db.ref('users/' + storedUid).once('value');
                const user = snapshot.val();
                if (user) {
                    currentUser = { uid: storedUid, ...user };
                }
            } catch (err) {
                // Ignore, will redirect below
            }
        }
    }
    if (currentUser) {
        await checkOfficerRole();
        await checkBackendHealth();
        await loadOfficerDashboard(); // Await to ensure users loaded before stats
        setupModal();
        setupQuickSearch();
    }
});

async function checkBackendHealth() {
    try {
        const health = await backendService.healthCheck();
        backendAvailable = health.status === 'healthy';
        
        if (backendAvailable) {
            console.log('✅ Backend services available');
            addBackendFeatures();
        } else {
            console.log('⚠️ Backend services unavailable');
        }
    } catch (error) {
        console.log('⚠️ Backend services unavailable:', error.message);
        backendAvailable = false;
    }
}

function addBackendFeatures() {
    // Add backend-powered buttons to officer dashboard
    const actionsContainer = document.querySelector('.officer-stats');
    if (actionsContainer) {
        const backendActions = document.createElement('div');
        backendActions.className = 'backend-actions';
        backendActions.innerHTML = `
            <div class="action-card">
                <h3>Advanced Tools</h3>
                <div class="action-buttons">
                    <button onclick="generateMonthlyReport()" class="btn btn-primary">Generate Monthly Report</button>
                    <button onclick="exportApplicationsData()" class="btn btn-success">Export Data</button>
                </div>
            </div>
        `;
        actionsContainer.appendChild(backendActions);
    }
}
async function checkOfficerRole() {
    try {
        const uid = currentUser && currentUser.uid ? currentUser.uid : localStorage.getItem('uid');
        const snapshot = await db.ref('users/' + uid).once('value');
        const userData = snapshot.val();
        if (!userData || userData.role !== 'officer') {
            window.location.href = 'dashboard.html';
            return;
        }
    } catch (error) {
        console.error('Error checking user role:', error);
        window.location.href = 'dashboard.html';
    }
}

// Backend-powered functions
async function generateMonthlyReport() {
    if (!backendAvailable) {
        alert('Backend services are not available');
        return;
    }

    try {
        const result = await backendService.generateReport('monthly', applications);
        if (result.success) {
            alert('Monthly report generated and downloaded successfully!');
        } else {
            alert('Error generating report: ' + result.error);
        }
    } catch (error) {
        alert('Error generating report: ' + error.message);
    }
}

async function exportApplicationsData() {
    if (!backendAvailable) {
        alert('Backend services are not available');
        return;
    }

    try {
        const result = await backendService.exportData('applications', applications);
        if (result.success) {
            alert('Applications data exported successfully!');
        } else {
            alert('Error exporting data: ' + result.error);
        }
    } catch (error) {
        alert('Error exporting data: ' + error.message);
    }
}

async function loadOfficerDashboard() {
    try {
        // Load all applications from Realtime Database
        const applicationsSnapshot = await db.ref('applications').once('value');
        const appsObj = applicationsSnapshot.val() || {};
        applications = Object.keys(appsObj).map(id => ({
            id,
            ...appsObj[id]
        })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

        // Load schemes from Realtime Database
        const schemesSnapshot = await db.ref('schemes').once('value');
        const schemesObj = schemesSnapshot.val() || {};
        schemes = Object.keys(schemesObj).map(id => ({
            id,
            ...schemesObj[id]
        }));

        // Load users from Realtime Database
        const usersSnapshot = await db.ref('users').once('value');
        const usersObj = usersSnapshot.val() || {};
        totalUsers = Object.keys(usersObj).length;

        updateOfficerStats();
        populateSchemeFilter();
        renderApplications();
        setupFilters();
    } catch (error) {
        console.error('Error loading officer dashboard:', error);
    }
}

function updateOfficerStats() {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10); // YYYY-MM-DD
    const monthStr = now.toISOString().slice(0, 7);   // YYYY-MM
    const yearStr = now.getFullYear().toString();

    // Helper to get date string from timestamp
    function getDateStr(ts) {
        if (!ts) return '';
        let dateObj;
        if (typeof ts === 'object' && ts.seconds) {
            dateObj = new Date(ts.seconds * 1000);
        } else {
            dateObj = new Date(ts);
        }
        return dateObj.toISOString().slice(0, 10);
    }
    function getMonthStr(ts) {
        if (!ts) return '';
        let dateObj;
        if (typeof ts === 'object' && ts.seconds) {
            dateObj = new Date(ts.seconds * 1000);
        } else {
            dateObj = new Date(ts);
        }
        return dateObj.toISOString().slice(0, 7);
    }
    function getYearStr(ts) {
        if (!ts) return '';
        let dateObj;
        if (typeof ts === 'object' && ts.seconds) {
            dateObj = new Date(ts.seconds * 1000);
        } else {
            dateObj = new Date(ts);
        }
        return dateObj.getFullYear().toString();
    }

    // Totals
    const totalApplications = applications.length;
    const pendingApplications = applications.filter(app => app.status === 'applied').length;
    const verifiedApplications = applications.filter(app => app.status === 'verified').length;
    const approvedApplications = applications.filter(app => app.status === 'approved').length;
    const rejectedApplications = applications.filter(app => app.status === 'rejected').length;
    const acceptedApplications = applications.filter(app => app.status === 'approved' || app.status === 'verified').length;

    // Today
    const todayApplications = applications.filter(app => getDateStr(app.createdAt) === todayStr).length;
    const todayApproved = applications.filter(app => app.status === 'approved' && getDateStr(app.updatedAt) === todayStr).length;
    const todayRejected = applications.filter(app => app.status === 'rejected' && getDateStr(app.updatedAt) === todayStr).length;
    const todayAccepted = applications.filter(app => (app.status === 'approved' || app.status === 'verified') && getDateStr(app.updatedAt) === todayStr).length;

    // This Month
    const monthApplications = applications.filter(app => getMonthStr(app.createdAt) === monthStr).length;
    const monthApproved = applications.filter(app => app.status === 'approved' && getMonthStr(app.updatedAt) === monthStr).length;
    const monthRejected = applications.filter(app => app.status === 'rejected' && getMonthStr(app.updatedAt) === monthStr).length;
    const monthAccepted = applications.filter(app => (app.status === 'approved' || app.status === 'verified') && getMonthStr(app.updatedAt) === monthStr).length;

    // This Year
    const yearApplications = applications.filter(app => getYearStr(app.createdAt) === yearStr).length;
    const yearApproved = applications.filter(app => app.status === 'approved' && getYearStr(app.updatedAt) === yearStr).length;
    const yearRejected = applications.filter(app => app.status === 'rejected' && getYearStr(app.updatedAt) === yearStr).length;
    const yearAccepted = applications.filter(app => (app.status === 'approved' || app.status === 'verified') && getYearStr(app.updatedAt) === yearStr).length;

    // Update main stats
    document.getElementById('totalApplications').textContent = totalApplications;
    document.getElementById('pendingApplications').textContent = pendingApplications;
    document.getElementById('verifiedApplications').textContent = verifiedApplications;
    document.getElementById('approvedApplications').textContent = approvedApplications;

    // Remove "Total Users" stat card
    let userStat = document.getElementById('totalUsers');
    if (userStat) {
        userStat.parentElement.remove(); // Remove the stat-card div
    }

    // Remove the scaleStats innerHTML block
    let scaleStats = document.getElementById('scaleStats');
    if (!scaleStats) {
        const statsContainer = document.querySelector('.officer-stats');
        if (statsContainer) {
            scaleStats = document.createElement('div');
            scaleStats.className = 'stat-card';
            scaleStats.id = 'scaleStats';
            statsContainer.appendChild(scaleStats);
        }
    }
    if (scaleStats) {
        scaleStats.innerHTML = '';
    }

    // Visualization data (add totalUsers)
    renderApplicationsCharts({
        today: {
            Applications: todayApplications,
            Approved: todayApproved,
            Rejected: todayRejected,
            Accepted: todayAccepted,
            TotalUsers: totalUsers
        },
        month: {
            Applications: monthApplications,
            Approved: monthApproved,
            Rejected: monthRejected,
            Accepted: monthAccepted,
            TotalUsers: totalUsers
        },
        year: {
            Applications: yearApplications,
            Approved: yearApproved,
            Rejected: yearRejected,
            Accepted: yearAccepted,
            TotalUsers: totalUsers
        }
    });
}

// Render three separate charts for Today, Month, Year
function renderApplicationsCharts(data) {
    // Chart containers
    const chartIds = [
        { id: 'applicationsChartToday', label: 'Today' },
        { id: 'applicationsChartMonth', label: 'This Month' },
        { id: 'applicationsChartYear', label: 'This Year' }
    ];
    const chartData = [data.today, data.month, data.year];

    // Remove previous charts if any
    chartIds.forEach(({ id }) => {
        if (window[id + 'Instance']) {
            window[id + 'Instance'].destroy();
        }
    });

    // Prepare datasets
    const categories = ['Applications', 'Approved', 'Rejected', 'Accepted', 'TotalUsers'];
    const colors = {
        Applications: '#6366f1',
        Approved: '#22c55e',
        Rejected: '#ef4444',
        Accepted: '#f59e42',
        TotalUsers: '#0ea5e9'
    };

    chartIds.forEach(({ id, label }, idx) => {
        const ctx = document.getElementById(id);
        if (!ctx) return;
        const currentData = chartData[idx];
        const datasets = categories.map(cat => ({
            label: cat === 'TotalUsers' ? 'Total Users' : cat,
            data: [currentData[cat]],
            backgroundColor: colors[cat],
            borderColor: colors[cat],
            borderWidth: 1,
            type: cat === 'TotalUsers' ? 'line' : 'bar',
            fill: false,
            yAxisID: cat === 'TotalUsers' ? 'y1' : 'y'
        }));

        window[id + 'Instance'] = new Chart(ctx, {
            data: {
                labels: [label],
                datasets: datasets
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { position: 'top' },
                    title: { display: false }
                },
                scales: {
                    x: { stacked: true },
                    y: { beginAtZero: true, stacked: true },
                    y1: {
                        beginAtZero: true,
                        position: 'right',
                        grid: { drawOnChartArea: false },
                        title: { display: true, text: 'Total Users' }
                    }
                }
            }
        });
    });
}

function populateSchemeFilter() {
    const select = document.getElementById('schemeFilter');
    select.innerHTML = '<option value="">All Schemes</option>';
    
    schemes.forEach(scheme => {
        const option = document.createElement('option');
        option.value = scheme.id;
        option.textContent = scheme.name;
        select.appendChild(option);
    });
}

function renderApplications(apps = applications) {
    const container = document.getElementById('applicationsContainer');
    if (apps.length === 0) {
        container.innerHTML = '<p class="no-results">No applications found.</p>';
        return;
    }
    container.innerHTML = apps.map(app => `
        <div class="application-card">
            <div class="application-header">
                <h3>${app.schemeName}</h3>
                <span class="status-badge status-${app.status}">${app.status.charAt(0).toUpperCase() + app.status.slice(1)}</span>
            </div>
            <div class="application-details">
                <p><strong>Applicant:</strong> ${app.applicantName}</p>
                <p><strong>Email:</strong> <a href="mailto:${app.applicantEmail}" style="color:#6366f1;text-decoration:underline;">${app.applicantEmail}</a></p>
                <p><strong>Phone:</strong> <a href="tel:${app.applicantPhone}" style="color:#6366f1;text-decoration:underline;">${app.applicantPhone}</a></p>
                <p><strong>Applied on:</strong> ${new Date(app.createdAt).toLocaleDateString()}</p>
                <p><strong>Family Income:</strong> ₹${app.familyIncome}</p>
                <p><strong>Reason:</strong> ${app.applicationReason}</p>
            </div>
            <div class="application-actions">
                <button onclick="reviewApplication('${app.id}')" class="btn btn-primary">Review</button>
                ${app.status === 'applied' ? `<button onclick="updateApplicationStatus('${app.id}', 'verified')" class="btn btn-secondary">Mark as Verified</button>` : ''}
            </div>
        </div>
    `).join('');
}

function setupFilters() {
    const statusFilter = document.getElementById('statusFilter');
    const schemeFilter = document.getElementById('schemeFilter');
    
    statusFilter.addEventListener('change', filterAndSearchApplications);
    schemeFilter.addEventListener('change', filterAndSearchApplications);
}

function setupQuickSearch() {
    const input = document.getElementById('quickSearchInput');
    if (input) {
        input.addEventListener('input', () => filterAndSearchApplications());
    }
}

function filterAndSearchApplications() {
    const statusFilter = document.getElementById('statusFilter').value;
    const schemeFilter = document.getElementById('schemeFilter').value;
    const searchValue = document.getElementById('quickSearchInput').value.trim().toLowerCase();

    let filteredApps = applications;

    if (statusFilter) {
        filteredApps = filteredApps.filter(app => app.status === statusFilter);
    }
    if (schemeFilter) {
        filteredApps = filteredApps.filter(app => app.schemeId === schemeFilter);
    }
    if (searchValue) {
        filteredApps = filteredApps.filter(app =>
            (app.applicantName && app.applicantName.toLowerCase().includes(searchValue)) ||
            (app.applicantEmail && app.applicantEmail.toLowerCase().includes(searchValue)) ||
            (app.applicantPhone && app.applicantPhone.toLowerCase().includes(searchValue)) ||
            (app.schemeName && app.schemeName.toLowerCase().includes(searchValue))
        );
    }
    renderApplications(filteredApps);
}

function renderFilteredApplications(filteredApps) {
    const container = document.getElementById('applicationsContainer');
    
    if (filteredApps.length === 0) {
        container.innerHTML = '<p class="no-results">No applications found matching your criteria.</p>';
        return;
    }

    container.innerHTML = filteredApps.map(app => `
        <div class="application-card">
            <div class="application-header">
                <h3>${app.schemeName}</h3>
                <span class="status-badge status-${app.status}">${app.status.charAt(0).toUpperCase() + app.status.slice(1)}</span>
            </div>
            <div class="application-details">
                <p><strong>Applicant:</strong> ${app.applicantName}</p>
                <p><strong>Email:</strong> <a href="mailto:${app.applicantEmail}" style="color:#6366f1;text-decoration:underline;">${app.applicantEmail}</a></p>
                <p><strong>Phone:</strong> <a href="tel:${app.applicantPhone}" style="color:#6366f1;text-decoration:underline;">${app.applicantPhone}</a></p>
                <p><strong>Applied on:</strong> ${new Date(app.createdAt).toLocaleDateString()}</p>
                <p><strong>Family Income:</strong> ₹${app.familyIncome}</p>
                <p><strong>Reason:</strong> ${app.applicationReason}</p>
            </div>
            <div class="application-actions">
                <button onclick="reviewApplication('${app.id}')" class="btn btn-primary">Review</button>
                ${app.status === 'applied' ? `<button onclick="updateApplicationStatus('${app.id}', 'verified')" class="btn btn-secondary">Mark as Verified</button>` : ''}
            </div>
        </div>
    `).join('');
}

function setupModal() {
    // Setup close button for modal
    const modal = document.getElementById('reviewModal');
    const closeBtn = modal.querySelector('.close');
    if (closeBtn) {
        closeBtn.onclick = function() {
            modal.style.display = 'none';
        };
    }
    // Optional: close modal when clicking outside the modal-content
    window.onclick = function(event) {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    };
}

function reviewApplication(applicationId) {
    const app = applications.find(a => a.id === applicationId);
    if (!app) return;

    const modal = document.getElementById('reviewModal');
    const modalContent = document.getElementById('modalContent');
    
    modalContent.innerHTML = `
        <div class="review-modal-card" style="position:fixed;left:0;top:0;width:100vw;height:100vh;margin:0;padding:0;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;overflow-y:auto;z-index:1001;">
            <button id="closeReviewModal" style="position:absolute;top:24px;right:32px;font-size:2rem;background:none;border:none;color:#6b7280;cursor:pointer;z-index:1002;">&times;</button>
            <h3 style="font-size:2rem;font-weight:700;margin:2rem 0 1rem 0;background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;text-align:center;">${app.schemeName}</h3>
            <div class="review-details" style="width:90%;max-width:900px;margin-bottom:2rem;">
                <p><strong>Applicant:</strong> ${app.applicantName}</p>
                <p><strong>Email:</strong> ${app.applicantEmail}</p>
                <p><strong>Phone:</strong> ${app.applicantPhone}</p>
                <p><strong>Age:</strong> ${app.applicantAge}</p>
                <p><strong>Address:</strong> ${app.applicantAddress}</p>
                <p><strong>Family Income:</strong> ₹${app.familyIncome}</p>
                <p><strong>Reason:</strong> ${app.applicationReason}</p>
                <p><strong>Status:</strong> 
                    <select id="statusSelect" style="margin-left:8px;">
                        <option value="applied" ${app.status === 'applied' ? 'selected' : ''}>Applied</option>
                        <option value="verified" ${app.status === 'verified' ? 'selected' : ''}>Verified</option>
                        <option value="approved" ${app.status === 'approved' ? 'selected' : ''}>Approved</option>
                        <option value="rejected" ${app.status === 'rejected' ? 'selected' : ''}>Rejected</option>
                    </select>
                    <button onclick="changeStatusFromModal('${app.id}')" class="btn btn-secondary" style="margin-left:8px;">Change Status</button>
                </p>
            </div>
            ${app.documents && app.documents.length > 0 ? `
                <div class="documents-section" style="width:90%;max-width:900px;margin-bottom:2rem;">
                    <h4 style="margin-bottom:0.5rem;">Documents</h4>
                    <div class="document-list" style="display:flex;flex-wrap:wrap;gap:20px;">
                        ${app.documents.map(doc => {
                            // Get file extension
                            let fileName = doc.fileName || doc.name || '';
                            let ext = fileName.split('.').pop().toLowerCase();
                            let isImage = ['jpg', 'jpeg', 'png'].includes(ext);
                            let isPdf = ext === 'pdf';
                            let url = doc.url || null;
                            let base64 = doc.base64 || null;
                            let previewHtml = '';

                            if (url) {
                                if (isImage) {
                                    previewHtml = `
                                        <div style="text-align:center;">
                                            <img src="${url}" alt="${doc.name}" style="max-width:120px;max-height:120px;border-radius:8px;box-shadow:0 2px 8px #eee;margin-bottom:8px;">
                                            <div>
                                                <button class="btn btn-link" onclick="downloadFileFromUrl('${url}','${encodeURIComponent(fileName)}')">Download</button>
                                            </div>
                                        </div>
                                    `;
                                } else if (isPdf) {
                                    previewHtml = `
                                        <div style="text-align:center;">
                                            <a href="${url}" target="_blank">
                                                <img src="https://cdn.jsdelivr.net/gh/edent/SuperTinyIcons/images/svg/pdf.svg" alt="PDF" style="width:48px;height:48px;margin-bottom:8px;">
                                            </a>
                                            <div>
                                                <span>${doc.name}</span>
                                                <button class="btn btn-link" onclick="downloadFileFromUrl('${url}','${encodeURIComponent(fileName)}')">Download</button>
                                            </div>
                                        </div>
                                    `;
                                } else {
                                    previewHtml = `
                                        <div style="text-align:center;">
                                            <span>${doc.name}</span>
                                            <button class="btn btn-link" onclick="downloadFileFromUrl('${url}','${encodeURIComponent(fileName)}')">Download</button>
                                        </div>
                                    `;
                                }
                            } else if (base64) {
                                if (isImage) {
                                    previewHtml = `
                                        <div style="text-align:center;">
                                            <img src="${decodeURIComponent(base64)}" alt="${doc.name}" style="max-width:120px;max-height:120px;border-radius:8px;box-shadow:0 2px 8px #eee;margin-bottom:8px;">
                                            <div>
                                                <button class="btn btn-link" onclick="downloadBase64File('${encodeURIComponent(base64)}','${encodeURIComponent(fileName)}')">Download</button>
                                            </div>
                                        </div>
                                    `;
                                } else if (isPdf) {
                                    previewHtml = `
                                        <div style="text-align:center;">
                                            <a href="#" onclick="downloadBase64File('${encodeURIComponent(base64)}','${encodeURIComponent(fileName)}');return false;">
                                                <img src="https://cdn.jsdelivr.net/gh/edent/SuperTinyIcons/images/svg/pdf.svg" alt="PDF" style="width:48px;height:48px;margin-bottom:8px;">
                                            </a>
                                            <div>
                                                <span>${doc.name}</span>
                                                <button class="btn btn-link" onclick="downloadBase64File('${encodeURIComponent(base64)}','${encodeURIComponent(fileName)}')">Download</button>
                                            </div>
                                        </div>
                                    `;
                                } else {
                                    previewHtml = `
                                        <div style="text-align:center;">
                                            <span>${doc.name}</span>
                                            <button class="btn btn-link" onclick="downloadBase64File('${encodeURIComponent(base64)}','${encodeURIComponent(fileName)}')">Download</button>
                                        </div>
                                    `;
                                }
                            } else {
                                previewHtml = `<span>${doc.name} (No file)</span>`;
                            }
                            return previewHtml;
                        }).join('')}
                    </div>
                </div>
            ` : ''}
            <div class="officer-notes-section" style="width:90%;max-width:900px;">
                <h4 style="margin-bottom:0.5rem;">Officer Notes</h4>
                <textarea id="officerNotes" placeholder="Add notes about this application..." rows="4" style="width:100%;border-radius:8px;border:1px solid #e2e8f0;padding:0.75rem;">${app.officerNotes || ''}</textarea>
                <button onclick="saveOfficerNotes('${app.id}')" class="btn btn-primary" style="margin-top:10px;">Save Notes</button>
            </div>
        </div>
    `;
    // Add close button handler
    setTimeout(() => {
        const closeBtn = document.getElementById('closeReviewModal');
        if (closeBtn) {
            closeBtn.onclick = function() {
                modal.style.display = 'none';
            };
        }
    }, 0);

    modal.style.display = 'block';
}

// Change status from modal
async function changeStatusFromModal(applicationId) {
    const status = document.getElementById('statusSelect').value;
    try {
        await db.ref('applications/' + applicationId).update({
            status: status,
            updatedAt: Date.now()
        });
        alert('Status updated successfully!');
        // Update local data and re-render
        const app = applications.find(a => a.id === applicationId);
        if (app) app.status = status;
        renderApplications();
        // Optionally close modal
        // document.getElementById('reviewModal').style.display = 'none';
    } catch (error) {
        alert('Error updating status. Please try again.');
    }
}

// Download base64 as file
window.downloadBase64File = function(base64, fileName) {
    try {
        const decoded = decodeURIComponent(base64);
        const arr = decoded.split(',');
        const mime = arr[0].match(/:(.*?);/)[1];
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while(n--) {
            u8arr[n] = bstr.charCodeAt(n);
        }
        const blob = new Blob([u8arr], {type: mime});
        const link = document.createElement('a');
        link.href = window.URL.createObjectURL(blob);
        link.download = decodeURIComponent(fileName);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    } catch (e) {
        alert('Could not download file.');
    }
};

// Download file from URL
window.downloadFileFromUrl = function(url, fileName) {
    try {
        const link = document.createElement('a');
        link.href = url;
        link.download = decodeURIComponent(fileName);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    } catch (e) {
        alert('Could not download file.');
    }
};

/**
 * Fetch a single application by its ID from the applications node.
 * @param {string} appId - The application key (e.g., "-OVYioqdMXW8VnR_sbc5")
 * @returns {Promise<Object|null>} The application object or null if not found
 */
async function getApplicationById(appId) {
    try {
        const snapshot = await db.ref('applications/' + appId).once('value');
        const app = snapshot.val();
        if (app) {
            return { id: appId, ...app };
        }
        return null;
    } catch (error) {
        console.error('Error fetching application by ID:', error);
        return null;
    }
}

// Example usage:
// getApplicationById('-OVYioqdMXW8VnR_sbc5').then(app => console.log(app));