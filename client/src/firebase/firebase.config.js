// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Without this config every Firebase call fails with an obscure error and the page stays blank,
// so say what is wrong instead.
let firebaseConfig = {};
try {
  firebaseConfig = JSON.parse(import.meta.env.VITE_FIREBASE_CONFIG || "{}");
} catch {
  // handled below, like a missing config
}
if (!firebaseConfig.apiKey) {
  throw new Error("VITE_FIREBASE_CONFIG is missing, not valid JSON, or has no apiKey. Copy client/.env.example to client/.env and fill it in.");
}

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// analytics is only downloaded when there is a measurement id to send to
if (firebaseConfig.measurementId) {
  import("firebase/analytics")
    .then(({ getAnalytics, isSupported }) => isSupported().then((yes) => yes && getAnalytics(app)))
    .catch(() => {});
}

export default app; 