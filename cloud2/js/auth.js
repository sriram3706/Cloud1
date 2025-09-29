// Authentication management
let currentUser = null;

// Always update currentUser on auth state change
auth.onAuthStateChanged((user) => {
    currentUser = user;
    // No conditions, no redirects, just update currentUser
});

// Register form handler: store all registration details directly under users/{uid}
if (document.getElementById('registerForm')) {
    document.getElementById('registerForm').addEventListener('submit', async (e) => {
        e.preventDefault();

        const name = document.getElementById('name').value;
        const email = document.getElementById('email').value;
        const phone = document.getElementById('phone').value;
        const role = document.getElementById('role').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const errorMessage = document.getElementById('error-message');
        const loading = document.getElementById('loading');

        if (password !== confirmPassword) {
            errorMessage.textContent = 'Passwords do not match';
            return;
        }

        loading.style.display = 'block';
        errorMessage.textContent = '';

        try {
            const userCredential = await auth.createUserWithEmailAndPassword(email, password);
            const user = userCredential.user;
            if (user && user.uid) {
                localStorage.setItem('uid', user.uid); // Persist UID after registration
                // Store all registration data in Realtime Database under users/{uid}
                await db.ref('users/' + user.uid).set({
                    name: name,
                    email: email,
                    phone: phone,
                    role: role,
                    verified: role === 'officer' ? false : true, // Officers need verification
                    createdAt: Date.now(),
                    updatedAt: Date.now()
                });
                // Redirect based on role
                if (role === 'officer') {
                    window.location.href = 'officer-status.html';
                } else {
                    window.location.href = 'dashboard.html';
                }
            }
        } catch (error) {
            errorMessage.textContent = getErrorMessage(error.code);
            loading.style.display = 'none';
        }
    });
}

// Login form handler: check user role and officer verification
if (document.getElementById('loginForm')) {
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();

        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const errorMessage = document.getElementById('error-message');
        const loading = document.getElementById('loading');

        loading.style.display = 'block';
        errorMessage.textContent = '';

        try {
            const userCredential = await auth.signInWithEmailAndPassword(email, password);
            const user = userCredential.user;
            if (user && user.uid) {
                localStorage.setItem('uid', user.uid); // Persist UID after login
                // Fetch user role and verification status from database
                const snapshot = await db.ref('users/' + user.uid).once('value');
                const userData = snapshot.val();
                if (userData && userData.role === 'officer') {
                    if (userData.verified === true) {
                        window.location.href = 'officer.html';
                    } else {
                        window.location.href = 'officer-status.html';
                    }
                } else {
                    window.location.href = 'dashboard.html';
                }
                return;
            }
        } catch (error) {
            errorMessage.textContent = getErrorMessage(error.code);
            loading.style.display = 'none';
        }
    });
}

// Logout handler: always allow logout
document.addEventListener('DOMContentLoaded', () => {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            try {
                await auth.signOut();
                window.location.href = 'index.html';
            } catch (error) {
                console.error('Error signing out:', error);
            }
        });
    }
});

// Get current user: always resolve with user or null, no role/UID checks
function getCurrentUser() {
    return new Promise((resolve) => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            unsubscribe();
            if (user && user.uid) {
                localStorage.setItem('uid', user.uid);
                resolve(user);
            } else {
                // Try to get UID from localStorage
                const storedUid = localStorage.getItem('uid');
                if (storedUid) {
                    db.ref('users/' + storedUid).once('value').then(snapshot => {
                        const userData = snapshot.val();
                        if (userData) {
                            resolve({ uid: storedUid, ...userData });
                        } else {
                            resolve(null);
                        }
                    }).catch(() => resolve(null));
                } else {
                    resolve(null);
                }
            }
        });
    });
}

// Error message helper (unchanged)
function getErrorMessage(errorCode) {
    const errorMessages = {
        'auth/user-not-found': 'No user found with this email address',
        'auth/wrong-password': 'Invalid password',
        'auth/email-already-in-use': 'Email address is already registered',
        'auth/weak-password': 'Password should be at least 6 characters',
        'auth/invalid-email': 'Invalid email address',
        'auth/too-many-requests': 'Too many failed attempts. Please try again later',
        'auth/operation-not-allowed': 'Operation not allowed',
        'auth/user-disabled': 'User account has been disabled'
    };

    return errorMessages[errorCode] || 'An error occurred. Please try again.';
}