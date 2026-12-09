// firebase.js: the only file that talks to Firebase

import { initializeApp } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-app.js";
import { getFirestore, collection, getDocs } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA-p2GLgM3mZ8IDSdbTPkD7uDT7MdpcGDQ",
  authDomain: "mmupastpapers.firebaseapp.com",
  projectId: "mmupastpapers",
  storageBucket: "mmupastpapers.firebasestorage.app",
  messagingSenderId: "278232424174",
  appId: "1:278232424174:web:c444821daf95288e9b1dff"
};

// Connect to your project, then to its database
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Get every paper from the "papers" collection as a plain list of objects.
export async function fetchPapers() {
    const snapshot = await getDocs(collection(db, "papers"));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}