// Ensure firebase is loaded
if (typeof firebase === 'undefined') {
    // Show a clear error in the UI if possible
    document.body.innerHTML = '<div style="color:red;padding:2em;text-align:center">Critical Error: Firebase SDK not loaded.<br>Please ensure all Firebase scripts are included <b>before</b> js/firebase-config.js in your HTML.<br>Check your <code>&lt;script&gt;</code> order.</div>';
    throw new Error('Firebase SDK not loaded. Please include Firebase scripts before firebase-config.js');
}

// Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyBj11tH2eqX4uoz39a4MzG6FjZe1dN_UVM",
    authDomain: "aptiverse-317a8.firebaseapp.com",
    projectId: "aptiverse-317a8",
    storageBucket: "aptiverse-317a8.appspot.com", // <-- fixed typo
    messagingSenderId: "593343088993",
    appId: "1:593343088993:android:c8fda24206896023b99d20",
    databaseURL: "https://aptiverse-317a8-default-rtdb.firebaseio.com"
};

// Initialize Firebase only if not already initialized
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

// Initialize Firebase services safely
const auth = typeof firebase.auth === 'function' ? firebase.auth() : null;
const db = typeof firebase.database === 'function' ? firebase.database() : null;
const storage = typeof firebase.storage === 'function' ? firebase.storage() : null;

// Expose globally only if initialized
if (auth) window.auth = auth;
if (db) window.db = db;
if (storage) window.storage = storage;



// Helper to check if Email/Password sign-in is enabled (manual reminder)
function remindEnableEmailPasswordAuth() {
    // This cannot be checked programmatically, so remind in console
    console.log(
        'REMINDER: Ensure "Email/Password" sign-in is enabled in your Firebase Console > Authentication > Sign-in method.'
    );
}
remindEnableEmailPasswordAuth();

// Initialize sample data
// initializeSampleData();

async function initializeSampleData() {
    try {
        // Check if schemes already exist
        const schemesSnapshot = await db.ref('schemes').limitToFirst(1).once('value');
        if (!schemesSnapshot.exists()) {
            // Add sample schemes
            const sampleSchemes = [
                {
                    name: "Pradhan Mantri Awas Yojana",
                    category: "housing",
                    description: "Housing scheme for economically weaker sections to provide affordable housing",
                    eligibility: "Annual income below ₹6 lakh, no existing house ownership",
                    benefits: "Subsidized housing loan, direct benefit transfer",
                    documents: ["Aadhar Card", "Income Certificate", "Bank Statement", "Property Documents"]
                },
                {
                    name: "Ayushman Bharat Scheme",
                    category: "healthcare",
                    description: "National health protection scheme providing health insurance coverage",
                    eligibility: "Families as per SECC database, BPL families",
                    benefits: "Health insurance up to ₹5 lakh per family per year",
                    documents: ["Aadhar Card", "Ration Card", "Income Certificate", "Medical Records"]
                },
                {
                    name: "PM Kisan Samman Nidhi",
                    category: "agriculture",
                    description: "Income support scheme for farmers",
                    eligibility: "Small and marginal farmers with cultivable land",
                    benefits: "₹6,000 per year in three installments",
                    documents: ["Aadhar Card", "Land Records", "Bank Details", "Voter ID"]
                },
                {
                    name: "Beti Bachao Beti Padhao",
                    category: "education",
                    description: "Scheme for girl child education and empowerment",
                    eligibility: "Girl children from economically disadvantaged families",
                    benefits: "Educational scholarships, skill development programs",
                    documents: ["Birth Certificate", "Aadhar Card", "Income Certificate", "School Records"]
                },
                {
                    name: "Mahatma Gandhi NREGA",
                    category: "employment",
                    description: "Rural employment guarantee scheme",
                    eligibility: "Rural households willing to do manual work",
                    benefits: "Guaranteed 100 days of employment per year",
                    documents: ["Aadhar Card", "Job Card", "Bank Details", "Address Proof"]
                }
            ];

            for (const scheme of sampleSchemes) {
                await db.ref('schemes').push(scheme);
            }
            console.log('Sample schemes added successfully');
        }
    } catch (error) {
        console.error('Error initializing sample data:', error);
    }
}