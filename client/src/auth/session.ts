const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

export type SessionResponse =
  | { authenticated: false }
  | {
      authenticated: true;
      user: { id: string; displayName: string; email?: string; photo?: string };
    };

export const getSession = async (): Promise<SessionResponse> => {
  const res = await fetch(`${apiBaseUrl}/api/auth/me`, {
    credentials: "include",
  });

  if (!res.ok) {
    return { authenticated: false };
  }

  return (await res.json()) as SessionResponse;
};

export const logout = async () => {
  await fetch(`${apiBaseUrl}/api/auth/logout`, {
    method: "POST",
    credentials: "include",
  });
};

export const loginUrl = `${apiBaseUrl}/api/auth/login`;
