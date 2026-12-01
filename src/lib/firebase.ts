import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAnalytics, isSupported, type Analytics } from "firebase/analytics";

// Firebase web config is public by design (it identifies the project, it is not a secret).
const firebaseConfig = {
  apiKey: "AIzaSyBfmvwE_om32sQLB8EgBpfBwfBRTRSBNko",
  authDomain: "softwarelab-by-encorange.firebaseapp.com",
  projectId: "softwarelab-by-encorange",
  storageBucket: "softwarelab-by-encorange.appspot.com",
  messagingSenderId: "182804209799",
  appId: "1:182804209799:web:384dd4de2413aa8e951822",
  measurementId: "G-WG6K1686BX",
};

function firebaseApp(): FirebaseApp {
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

let analyticsPromise: Promise<Analytics | null> | null = null;

/** Lazily initialises Firebase Analytics in the browser; resolves to null where unsupported. */
export function getAnalyticsInstance(): Promise<Analytics | null> {
  if (typeof window === "undefined") return Promise.resolve(null);

  analyticsPromise ??= isSupported()
    .then((supported) => (supported ? getAnalytics(firebaseApp()) : null))
    .catch(() => null);

  return analyticsPromise;
}
