import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  setCors,
  getEmailFromFirebaseToken,
  checkAdminInSupabase,
} from "../_adminAuth.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCors(res, "GET, OPTIONS");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed. Use GET." });
  }

  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");

  try {
    const email = await getEmailFromFirebaseToken(req.headers.authorization);
    if (!email) {
      return res.status(200).json({ isAdmin: false });
    }

    const isAdmin = await checkAdminInSupabase(email);
    return res.status(200).json({ isAdmin, email });
  } catch (err) {
    console.error("Exception in check-admin handler:", err);
    return res.status(200).json({ isAdmin: false });
  }
}