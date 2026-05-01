import fs from "fs";
import path from "path";
import { config } from "./env";

export type GoogleCredentials = {
  clientId: string;
  clientSecret: string;
};

export const loadGoogleCredentials = (): GoogleCredentials => {
  if (config.googleClientId && config.googleClientSecret) {
    return {
      clientId: config.googleClientId,
      clientSecret: config.googleClientSecret,
    };
  }

  if (!config.googleSecretPath) {
    throw new Error(
      "Missing GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET or GOOGLE_CLIENT_SECRET_PATH",
    );
  }

  const resolvedPath = path.isAbsolute(config.googleSecretPath)
    ? config.googleSecretPath
    : path.resolve(config.repositoryRoot, config.googleSecretPath);

  const raw = fs.readFileSync(resolvedPath, "utf-8");
  const parsed = JSON.parse(raw) as {
    web?: { client_id?: string; client_secret?: string };
  };

  if (!parsed.web?.client_id || !parsed.web?.client_secret) {
    throw new Error("Invalid Google client secret JSON format");
  }

  return {
    clientId: parsed.web.client_id,
    clientSecret: parsed.web.client_secret,
  };
};
