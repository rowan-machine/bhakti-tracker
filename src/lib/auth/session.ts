import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_NAME, signSessionToken, verifySessionToken } from "./token";
import type { Session } from "./token";

const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export function isProduction() {
  return process.env.NODE_ENV === "production";
}

export type { Session };

export async function signSession(user = "bhakti"): Promise<string> {
  return signSessionToken(user);
}

export async function verifySession(token: string): Promise<Session | null> {
  return verifySessionToken(token);
}

export async function setSessionCookie(value: string) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, value, {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(COOKIE_NAME);
  if (!cookie?.value) return null;
  return verifySession(cookie.value);
}

export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function checkPassword(plain: string): Promise<boolean> {
  const hash = process.env.APP_PASSWORD_HASH;
  if (!hash) throw new Error("APP_PASSWORD_HASH not set");
  return bcrypt.compare(plain, hash);
}

export async function login(password: string): Promise<boolean> {
  const ok = await checkPassword(password);
  if (!ok) return false;
  const token = await signSession();
  await setSessionCookie(token);
  return true;
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}
