import { Router } from "express";
import { AdminController } from "../controllers/admin.controller.js";
import { FeatureGateController } from "../controllers/featureGate.controller.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";

export const adminRouter = Router();

adminRouter.use(requireAuth, requireAdmin);

adminRouter.get("/users", AdminController.getUsers);
adminRouter.patch("/users/:userId/subscription", AdminController.updateSubscription);
adminRouter.get("/activities", AdminController.getActivities);

adminRouter.get("/settings", AdminController.getSettings);
adminRouter.post("/settings", AdminController.saveSettings);

adminRouter.get("/stats", AdminController.getStats);
adminRouter.get("/analytics", AdminController.getAnalytics);

adminRouter.get("/early-bird", AdminController.listEarlyBird);
adminRouter.patch("/early-bird/:id", AdminController.reviewEarlyBird);

adminRouter.get("/feature-gates", FeatureGateController.adminList);
adminRouter.patch("/feature-gates/:key", FeatureGateController.adminUpdate);
adminRouter.post("/feature-gates/:key/users", FeatureGateController.adminAddUser);
adminRouter.delete("/feature-gates/:key/users/:userId", FeatureGateController.adminRemoveUser);
adminRouter.get("/feature-access-requests", FeatureGateController.adminListRequests);
adminRouter.patch("/feature-access-requests/:id", FeatureGateController.adminReviewRequest);
