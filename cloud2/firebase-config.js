// Make sure to include Firebase scripts in your HTML before this file

// Your Firebase configuration
const firebaseConfig = {
    // ...your firebase config...
};

// Initialize Firebase only if not already initialized
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

// Export the database reference
const db = firebase.database();

export { db };