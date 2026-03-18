import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'

// Paste your Firebase config here
const firebaseConfig = {
  apiKey: "AIzaSyCr97eDXDqmIhyvhiYMdhUnMNU2_62pkqY",
  authDomain: "math-games-001.firebaseapp.com",
  projectId: "math-games-001",
  storageBucket: "math-games-001.firebasestorage.app",
  messagingSenderId: "607437064359",
  appId: "1:607437064359:web:f34283f63fc612a2333382"
}

const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)



