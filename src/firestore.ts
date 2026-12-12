// Firestore client, kept out of src/firebase.ts so only the (lazy-loaded) admin pages pull it in.
import { getFirestore } from "firebase/firestore";
import { app } from "./firebase";

export const firestore = getFirestore(app);
