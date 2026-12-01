import { Router } from "express";
import { CustomerController } from "../controllers/customer.controller.js";
import { AiJobsController } from "../controllers/aiJobs.controller.js";
import { HackathonsController } from "../controllers/hackathons.controller.js";
import { GrowthController } from "../controllers/growth.controller.js";
import { FeatureGateController } from "../controllers/featureGate.controller.js";
import { requireAuth } from "../middleware/auth.js";

export const customerRouter = Router();

customerRouter.use(requireAuth);

customerRouter.patch("/profile", CustomerController.updateProfile);
customerRouter.patch("/settings", CustomerController.updateSettings);
customerRouter.delete("/account", CustomerController.deleteAccount);
customerRouter.post("/activity", CustomerController.logActivity);
customerRouter.post("/feedback", CustomerController.submitFeedback);
customerRouter.get("/feature-gates", FeatureGateController.customerList);
customerRouter.post("/feature-access-requests", FeatureGateController.customerRequestAccess);
customerRouter.get("/logs", CustomerController.getLogs);

customerRouter.get("/smtp", CustomerController.getSmtpConfigs);
customerRouter.post("/smtp", CustomerController.createSmtpConfig);
customerRouter.patch("/smtp/:id", CustomerController.updateSmtpConfig);
customerRouter.delete("/smtp/:id", CustomerController.deleteSmtpConfig);
customerRouter.post("/smtp/:id/default", CustomerController.setDefaultSmtp);
customerRouter.post("/smtp/:id/test", CustomerController.testSmtpConfig);

customerRouter.get("/templates", CustomerController.getTemplates);
customerRouter.post("/templates", CustomerController.createTemplate);
customerRouter.post("/templates/bulk", CustomerController.bulkCreateTemplates);
customerRouter.patch("/templates/:id", CustomerController.updateTemplate);
customerRouter.delete("/templates/:id", CustomerController.deleteTemplate);

customerRouter.get("/scheduled", CustomerController.getScheduled);
customerRouter.post("/scheduled", CustomerController.createScheduled);
customerRouter.patch("/scheduled/:id", CustomerController.updateScheduled);
customerRouter.delete("/scheduled/:id", CustomerController.deleteScheduled);
customerRouter.post("/scheduled/:id/send-now", CustomerController.sendScheduledNow);

customerRouter.post("/send-email", CustomerController.sendEmailOnDemand);

// AI Jobs — domain interests + Serper Google Search openings
customerRouter.get("/ai-jobs/domains", AiJobsController.getDomains);
customerRouter.get("/ai-jobs/interest", AiJobsController.getInterest);
customerRouter.put("/ai-jobs/interest", AiJobsController.saveInterest);
customerRouter.get("/ai-jobs/listings", AiJobsController.listJobs);
customerRouter.post("/ai-jobs/refresh", AiJobsController.refreshJobs);

// Hackathons — latest open/upcoming events (Devpost)
customerRouter.get("/hackathons", HackathonsController.list);

// Growth freemium features
customerRouter.get("/growth/usage", GrowthController.usage);
customerRouter.post("/growth/ai-writer", GrowthController.generateColdEmail);
customerRouter.post("/growth/apply-draft", GrowthController.generateApplyDraft);
customerRouter.post("/growth/deliverability", GrowthController.deliverabilityScore);
customerRouter.post("/growth/lead-cleaner/analyze", GrowthController.analyzeLeads);
customerRouter.post("/growth/lead-cleaner/clean", GrowthController.cleanLeads);
customerRouter.post("/scheduled/:id/share", GrowthController.setShare);
