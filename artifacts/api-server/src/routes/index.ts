import { Router, type IRouter } from "express";
import healthRouter from "./health";
import legalRouter from "./legal";
import logErrorRouter from "./logError";
import deleteAccountRouter from "./deleteAccount";

const router: IRouter = Router();

router.use(healthRouter);
router.use(legalRouter);
router.use(logErrorRouter);
router.use(deleteAccountRouter);

export default router;
