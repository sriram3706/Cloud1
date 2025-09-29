// Application form functionality
let selectedScheme = null;
let backendAvailable = false;

document.addEventListener('DOMContentLoaded', async function() {
    // Always set window.currentUser for global access
    currentUser = await getCurrentUser();
    window.currentUser = currentUser;
    // If not authenticated, try to get UID from localStorage
    if (!currentUser) {
        const storedUid = localStorage.getItem('uid');
        if (storedUid) {
            try {
                const snapshot = await db.ref('users/' + storedUid).once('value');
                const user = snapshot.val();
                if (user) {
                    currentUser = { uid: storedUid, email: user.email, ...user };
                    window.currentUser = currentUser;
                }
            } catch (err) {
                // Ignore, will redirect below
            }
        }
    }
    if (currentUser) {
        await checkBackendHealth();
        await loadSchemeDetails();
    } else {
        alert('Please log in to apply for a scheme.');
        window.location.href = 'login.html';
    }
});

async function checkBackendHealth() {
    try {
        const health = await backendService.healthCheck();
        backendAvailable = health.status === 'healthy';
        
        if (backendAvailable) {
            console.log('✅ Backend verification available');
            addVerificationButton();
        }
    } catch (error) {
        console.log('⚠️ Backend verification unavailable');
        backendAvailable = false;
    }
}

function addVerificationButton() {
    const formActions = document.querySelector('.form-actions');
    if (formActions) {
        const verifyBtn = document.createElement('button');
        verifyBtn.type = 'button';
        verifyBtn.className = 'btn btn-secondary';
        verifyBtn.textContent = 'Verify Before Submit';
        verifyBtn.onclick = verifyApplicationData;
        formActions.insertBefore(verifyBtn, formActions.firstChild);
    }
}
async function loadSchemeDetails() {
    const urlParams = new URLSearchParams(window.location.search);
    const schemeId = urlParams.get('scheme');
    
    if (!schemeId) {
        window.location.href = 'schemes.html';
        return;
    }

    try {
        const snapshot = await db.ref('schemes/' + schemeId).once('value');
        const scheme = snapshot.val();
        if (!scheme) throw new Error('Scheme not found');

        selectedScheme = { id: schemeId, ...scheme };
        displaySchemeInfo();
        setupDocumentUpload();
        document.getElementById('applicationForm').style.display = 'block';
        setupApplicationForm(); // <-- Move here, after scheme and user are loaded
    } catch (error) {
        console.error('Error loading scheme:', error);
        alert('Error loading scheme details');
    }
}

function displaySchemeInfo() {
    const container = document.getElementById('schemeInfo');
    container.innerHTML = `
        <h2>${selectedScheme.name}</h2>
        <p class="scheme-category">${selectedScheme.category}</p>
        <p><strong>Description:</strong> ${selectedScheme.description}</p>
        <p><strong>Eligibility:</strong> ${selectedScheme.eligibility}</p>
        <p><strong>Benefits:</strong> ${selectedScheme.benefits}</p>
        <p><strong>Required Documents:</strong> ${selectedScheme.documents.join(', ')}</p>
    `;
}

function setupDocumentUpload() {
    const container = document.getElementById('documentUpload');
    container.innerHTML = selectedScheme.documents.map(doc => `
        <div class="document-upload-item">
            <label for="${doc.toLowerCase().replace(/\s+/g, '_')}">${doc}</label>
            <input type="file" 
                   id="${doc.toLowerCase().replace(/\s+/g, '_')}" 
                   name="${doc.toLowerCase().replace(/\s+/g, '_')}" 
                   accept=".pdf,.jpg,.jpeg,.png" 
                   required>
        </div>
    `).join('');
}

function setupApplicationForm() {
    const form = document.getElementById('applicationForm');
    form.addEventListener('submit', submitApplication);
    
    // Pre-fill user data
    if (currentUser) {
        document.getElementById('applicantEmail').value = currentUser.email;
        loadUserData();
    }
}

async function loadUserData() {
    try {
        const uid = currentUser && currentUser.uid ? currentUser.uid : localStorage.getItem('uid');
        if (!uid) return;
        const snapshot = await db.ref('users/' + uid).once('value');
        const user = snapshot.val();
        if (!user) throw new Error('User not found');

        document.getElementById('applicantName').value = user.name || '';
        document.getElementById('applicantPhone').value = user.phone || '';
    } catch (error) {
        console.error('Error loading user data:', error);
    }
}

async function submitApplication(e) {
    e.preventDefault();

    const loading = document.getElementById('loading');
    if (loading) loading.style.display = 'block';

    // Debug: log currentUser and db
    if (!window.db || !window.currentUser) {
        console.error('submitApplication: window.db:', window.db, 'window.currentUser:', window.currentUser);
        alert('Not authenticated or database not initialized.');
        if (loading) loading.style.display = 'none';
        return;
    }

    // Store UID in localStorage for future fallback
    if (currentUser && currentUser.uid) {
        localStorage.setItem('uid', currentUser.uid);
    }

    try {
        const formData = new FormData(e.target);

        // Validate required fields
        const requiredFields = [
            'applicantName', 'applicantEmail', 'applicantPhone',
            'applicantAge', 'applicantAddress', 'applicationReason', 'familyIncome'
        ];
        for (const field of requiredFields) {
            if (!formData.get(field)) {
                alert('Please fill all required fields.');
                if (loading) loading.style.display = 'none';
                return;
            }
        }

        const uploadedDocuments = await uploadDocuments(formData);

        const applicationData = {
            userId: currentUser.uid,
            schemeId: selectedScheme.id,
            schemeName: selectedScheme.name,
            applicantName: formData.get('applicantName'),
            applicantEmail: formData.get('applicantEmail'),
            applicantPhone: formData.get('applicantPhone'),
            applicantAge: parseInt(formData.get('applicantAge')),
            applicantAddress: formData.get('applicantAddress'),
            applicationReason: formData.get('applicationReason'),
            familyIncome: parseInt(formData.get('familyIncome')),
            documents: uploadedDocuments,
            status: 'applied',
            createdAt: Date.now(),
            updatedAt: Date.now()
        };

        // Debug: log data before sending
        // console.log('Submitting application:', applicationData);

        // Send to Realtime Database
        await db.ref('applications').push(applicationData);

        alert('Application submitted successfully!');
        window.location.href = 'status.html';

    } catch (error) {
        console.error('Error submitting application:', error);
        alert('Error submitting application. Please try again.');
        if (loading) loading.style.display = 'none';
    }
}

async function uploadDocuments(formData) {
    const documents = [];

    for (const doc of selectedScheme.documents) {
        const fieldName = doc.toLowerCase().replace(/\s+/g, '_');
        const file = formData.get(fieldName);

        if (file && file.size > 0) {
            try {
                // Convert file to base64
                const base64 = await fileToBase64(file);

                documents.push({
                    name: doc,
                    fileName: file.name,
                    base64: base64,
                    uploadedAt: new Date()
                });
            } catch (error) {
                console.error(`Error converting ${doc} to base64:`, error);
                throw new Error(`Failed to process ${doc}`);
            }
        }
    }

    return documents;
}

// Helper function to convert file to base64
function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

async function verifyApplicationData() {
    if (!backendAvailable) {
        alert('Backend verification services are not available');
        return;
    }

    const form = document.getElementById('applicationForm');
    const formData = new FormData(form);
    
    const applicationData = {
        applicantName: formData.get('applicantName'),
        applicantEmail: formData.get('applicantEmail'),
        applicantPhone: formData.get('applicantPhone'),
        applicantAge: parseInt(formData.get('applicantAge')),
        applicantAddress: formData.get('applicantAddress'),
        applicationReason: formData.get('applicationReason'),
        familyIncome: parseInt(formData.get('familyIncome')),
        schemeName: selectedScheme.name
    };

    try {
        const result = await backendService.verifyApplication(applicationData, selectedScheme);
        
        if (result.success) {
            const verification = result.verification;
            let message = `Verification Status: ${verification.status}\n\n`;
            
            if (verification.errors.length > 0) {
                message += `Errors:\n${verification.errors.join('\n')}\n\n`;
            }
            
            if (verification.warnings.length > 0) {
                message += `Warnings:\n${verification.warnings.join('\n')}\n\n`;
            }
            
            message += `Total Checks: ${verification.verification_summary.total_checks}`;
            
            alert(message);
        } else {
            alert('Error during verification: ' + result.error);
        }
    } catch (error) {
        alert('Error during verification: ' + error.message);
    }
}