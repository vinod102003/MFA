import express from "express";
import passport from "passport";

const router = express.Router();

import {
  register,
  login,
  authStatus,
  logout,
  setup2FA,
  verify2FA,
  reset2FA,
} from "../controllers/authController.js";

router.post("/register", register);
router.post("/login", passport.authenticate("local"), login);
router.get("/status", authStatus);
router.post("/logout", logout);

router.post(
  "/2fa/setup",
  (req, res, next) => {
    if (req.isAuthenticated()) return next();
    return res.status(401).json({ message: "User not authenticated" });
  },
  setup2FA
);
router.post(
  "/2fa/verify",
  (req, res, next) => {
    if (req.isAuthenticated()) return next();
    return res.status(401).json({ message: "User not authenticated" });
  },
  verify2FA
);
router.post(
  "/2fa/reset",
  (req, res, next) => {
    if (req.isAuthenticated()) return next();
    return res.status(401).json({ message: "User not authenticated" });
  },
  reset2FA
);

export default router;
