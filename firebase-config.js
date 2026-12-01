export const firebaseConfig = {
  apiKey: "AIzaSyCG98B2M2Aps3I0PGfhhk0UA78XlAuCAKU",
  authDomain: "kkomul-explorers-app.firebaseapp.com",
  projectId: "kkomul-explorers-app",
  storageBucket: "kkomul-explorers-app.firebasestorage.app",
  messagingSenderId: "785374633124",
  appId: "1:785374633124:web:e3297c4376a99bc35c9a31"
};

export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    !firebaseConfig.apiKey.startsWith("YOUR_") &&
    !firebaseConfig.projectId.startsWith("YOUR_")
  );
}
