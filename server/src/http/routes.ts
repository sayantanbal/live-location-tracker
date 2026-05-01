import { Router, Request, Response, NextFunction } from "express";
import passport from "passport";
import { config } from "../config/env";
import type { SessionUser } from "../auth/passport";

const router = Router();

router.get("/auth/login", passport.authenticate("google"));

router.get(
  "/auth/callback/google",
  passport.authenticate("google", {
    failureRedirect: `${config.clientOrigin}/?auth=failed`,
  }),
  (_req, res) => {
    res.redirect(`${config.clientOrigin}/?auth=success`);
  },
);

router.post(
  "/auth/logout",
  (req: Request, res: Response, next: NextFunction) => {
    req.logout((err) => {
      if (err) {
        return next(err);
      }
      req.session.destroy((destroyErr) => {
        if (destroyErr) {
          return next(destroyErr);
        }
        res.clearCookie("connect.sid");
        return res.status(200).json({ ok: true });
      });
    });
  },
);

router.get("/auth/me", (req: Request, res: Response) => {
  const user = req.user as SessionUser | undefined;
  if (!user) {
    return res.status(401).json({ authenticated: false });
  }

  return res.json({
    authenticated: true,
    user,
  });
});

export default router;
