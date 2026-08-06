import { Router, type IRouter } from "express";
import { createClient } from "@supabase/supabase-js";
import { logger } from "../lib/logger";

const router: IRouter = Router();

/**
 * POST /api/delete-account
 * Server-side account deletion using the Supabase service-role key.
 * The client must supply its current JWT as a Bearer token.
 *
 * Requires env vars:
 *   SUPABASE_URL            (same as EXPO_PUBLIC_SUPABASE_URL)
 *   SUPABASE_SERVICE_ROLE_KEY  (secret — never exposed to client)
 */
router.post("/delete-account", async (req, res) => {
  const authHeader = req.headers.authorization ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    res.status(401).json({ error: "Missing authorization token" });
    return;
  }

  // Accept both bare names and EXPO_PUBLIC_ prefixed variants so the endpoint
  // works without duplicating secrets in the environment.
  const supabaseUrl =
    process.env.SUPABASE_URL ?? process.env.EXPO_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    logger.error("SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not configured");
    res.status(503).json({ error: "Account deletion service not configured" });
    return;
  }

  try {
    // 1. Verify the user's JWT — use the anon key if available, else fall back
    //    to the service-role key (which can also validate tokens).
    const anonKey =
      process.env.SUPABASE_ANON_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    const anonClient = createClient(supabaseUrl, anonKey ?? serviceRoleKey);
    const { data: { user }, error: getUserError } = await anonClient.auth.getUser(token);

    if (getUserError || !user) {
      logger.warn({ getUserError }, "delete-account: invalid token");
      res.status(401).json({ error: "Invalid or expired token" });
      return;
    }

    // 2. Delete the user using the admin client (service role key)
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { error: deleteError } = await adminClient.auth.admin.deleteUser(user.id);

    if (deleteError) {
      logger.error({ deleteError, userId: user.id }, "delete-account: admin delete failed");
      res.status(500).json({ error: "Failed to delete account" });
      return;
    }

    logger.info({ userId: user.id }, "delete-account: user permanently deleted");
    res.status(200).json({ success: true });
  } catch (err) {
    logger.error({ err }, "delete-account: unexpected error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
