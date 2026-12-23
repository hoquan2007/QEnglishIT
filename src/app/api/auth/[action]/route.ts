import { authDestination } from "@/lib/auth-redirect";
import { hashPassword, verifyPassword } from "@/lib/auth/crypto";
import { sendLink } from "@/lib/auth/email";
import { readJson, sameOrigin } from "@/lib/auth/request";
import { currentSession, endAllSessions, endSession, startSession } from "@/lib/auth/session";
import { allow, consumeEmailToken, createAccount, createEmailToken, findByEmail, normalizeEmail, type Account } from "@/lib/auth/users";
import { d1 } from "@/lib/db/d1";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ action: string }> };

const json = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const fail = (status: number, message: string) => json({ error: { message } }, status);
const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");
const HOUR = 3600_000;

/** GET /api/auth/session */
export async function GET(_: Request, { params }: Context) {
  if ((await params).action !== "session") return fail(404, "Not found");
  return json({ user: (await currentSession())?.user ?? null });
}

async function sendVerification(request: Request, account: Pick<Account, "id" | "email">, next: string) {
  const url = new URL("/auth/verify", request.url);
  url.searchParams.set("token", await createEmailToken(account.id, "verify"));
  url.searchParams.set("next", next);
  await sendLink(account.email, {
    subject: "Xác nhận email QEnglishIT", text: "Bấm nút bên dưới để kích hoạt tài khoản của bạn.", button: "Kích hoạt tài khoản",
    url: url.href, note: "Liên kết có hiệu lực trong 24 giờ. Nếu bạn không đăng ký, hãy bỏ qua email này.",
  });
}

export async function POST(request: Request, { params }: Context) {
  if (!sameOrigin(request)) return fail(403, "Yêu cầu không hợp lệ.");
  const { action } = await params;
  if (action === "logout") {
    await endSession();
    return json({ ok: true });
  }
  const body = await readJson(request, 10_000);
  if (!body) return fail(400, "Dữ liệu gửi lên không hợp lệ.");
  const email = normalizeEmail(text(body.email, 200)), password = text(body.password, 1000);
  const ip = request.headers.get("cf-connecting-ip") ?? "local";
  if (!(await allow(`${action}:ip:${ip}`, 30, HOUR)) || (email && !(await allow(`${action}:email:${email}`, action === "login" ? 10 : 4, HOUR / (action === "login" ? 4 : 1))))) {
    return fail(429, "Bạn đã thử quá nhiều lần. Vui lòng đợi ít phút rồi thử lại.");
  }

  try {
    switch (action) {
      case "login": {
        const account = await findByEmail(email);
        if (!(await verifyPassword(password, account?.password_hash ?? null)) || !account) return fail(400, "Invalid login credentials");
        if (!account.email_verified_at) {
          await sendVerification(request, account, authDestination(null));
          return fail(400, "Email not confirmed");
        }
        await startSession(account.id);
        return json({ user: { id: account.id } });
      }
      case "signup": {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, "Email không hợp lệ.");
        if (password.length < 6) return fail(400, "Password should be at least 6 characters");
        const existing = await findByEmail(email);
        if (existing?.email_verified_at) return fail(400, "User already registered");
        const passwordHash = await hashPassword(password), name = text(body.name, 100).trim() || null;
        if (existing) await d1.all("UPDATE auth_users SET password_hash = ?, name = coalesce(?, name) WHERE id = ?", [passwordHash, name, existing.id]);
        const id = existing?.id ?? (await createAccount({ email, name, passwordHash, verified: false }));
        await sendVerification(request, { id, email }, authDestination(text(body.next, 500) || null));
        return json({ user: null });
      }
      case "forgot": {
        const account = await findByEmail(email);
        if (account) {
          const url = new URL("/reset-password", request.url);
          url.searchParams.set("token", await createEmailToken(account.id, "reset"));
          await sendLink(account.email, {
            subject: "Đặt lại mật khẩu QEnglishIT", text: "Bấm nút bên dưới để đặt mật khẩu mới.", button: "Đặt lại mật khẩu",
            url: url.href, note: "Liên kết có hiệu lực trong 1 giờ. Nếu bạn không yêu cầu, hãy bỏ qua email này.",
          });
        }
        return json({ ok: true }); // the same answer whether or not the address is known
      }
      case "password": {
        if (password.length < 6) return fail(400, "Password should be at least 6 characters");
        const token = text(body.token, 100);
        const userId = token ? await consumeEmailToken(token, "reset") : (await currentSession())?.user.id;
        if (!userId) return fail(400, "Liên kết đã hết hạn hoặc đã được dùng. Hãy yêu cầu liên kết mới.");
        // Opening the emailed link also proves the address.
        await d1.all("UPDATE auth_users SET password_hash = ?, email_verified_at = coalesce(email_verified_at, ?) WHERE id = ?", [await hashPassword(password), new Date().toISOString(), userId]);
        await endAllSessions(userId);
        await startSession(userId);
        return json({ user: { id: userId } });
      }
    }
  } catch (e) {
    console.error(`auth ${action} failed`, e);
    return fail(500, action === "signup" || action === "forgot" ? "Chưa gửi được email. Bạn có thể tiếp tục với Google." : "Có lỗi trên máy chủ. Vui lòng thử lại.");
  }
  return fail(404, "Not found");
}
