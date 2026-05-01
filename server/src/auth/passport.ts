import passport from "passport";
import { Strategy } from "passport-google-oidc";
import { loadGoogleCredentials } from "../config/googleOidc";
import { config } from "../config/env";

export type SessionUser = {
  id: string;
  displayName: string;
  email?: string;
  photo?: string;
};

type GoogleOidcProfile = {
  id: string;
  displayName?: string;
  emails?: Array<{ value?: string }>;
  photos?: Array<{ value?: string }>;
};

export const configurePassport = () => {
  const { clientId, clientSecret } = loadGoogleCredentials();

  passport.use(
    new Strategy(
      {
        clientID: clientId,
        clientSecret,
        callbackURL: `${config.serverBaseUrl}/api/auth/callback/google`,
        scope: ["openid", "profile", "email"],
      },
      (
        _issuer: string,
        profile: GoogleOidcProfile,
        done: (err: Error | null, user?: SessionUser | false) => void,
      ) => {
        const user: SessionUser = {
          id: profile.id,
          displayName: profile.displayName || "",
          email: profile.emails?.[0]?.value,
          photo: profile.photos?.[0]?.value,
        };

        return done(null, user);
      },
    ),
  );

  passport.serializeUser((user, done) => {
    done(null, user as SessionUser);
  });

  passport.deserializeUser((user, done) => {
    done(null, user as SessionUser);
  });
};
