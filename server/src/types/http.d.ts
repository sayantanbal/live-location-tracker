import type { SessionUser } from "../auth/passport";

declare module "http" {
  interface IncomingMessage {
    user?: SessionUser;
  }
}
