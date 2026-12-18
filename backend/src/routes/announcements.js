import { Router } from "express";
import { listAnnouncements } from "../services/store.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const announcements = await listAnnouncements(req.studentId);
    res.json({ announcements });
  } catch (err) {
    next(err);
  }
});

export default router;

