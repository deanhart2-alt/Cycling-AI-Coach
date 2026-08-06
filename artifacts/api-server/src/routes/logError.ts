import { Router, type IRouter } from "express";
import { logger } from "../lib/logger";

const router: IRouter = Router();

/**
 * POST /api/log-error
 * Receives client-side crash reports from the ErrorBoundary.
 * Body: { message, stack, componentStack, context }
 */
router.post("/log-error", (req, res) => {
  const { message, stack, componentStack, context } = req.body ?? {};

  logger.error(
    {
      clientError: {
        message: String(message ?? "Unknown error").slice(0, 2000),
        stack: String(stack ?? "").slice(0, 5000),
        componentStack: String(componentStack ?? "").slice(0, 3000),
        context: context ?? {},
      },
    },
    "Client crash report",
  );

  res.status(204).end();
});

export default router;
