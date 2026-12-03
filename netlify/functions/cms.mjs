import crypto from "node:crypto";

const REPO = "atelierharsh-2050/website1";
const BRANCH = "main";
const COOKIE_NAME = "ha_admin_session";
const ALLOWED_FILES = new Set(["site", "services", "works", "posts"]);

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });

const getSecrets = () => ({
  adminPassword: Netlify.env.get("ADMIN_PASSWORD") || "",
  githubToken: Netlify.env.get("GITHUB_TOKEN") || "",
});

const signToken = (payload, secret) => {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  return `${data}.${sig}`;
};

const verifyToken = (token, secret) => {
  if (!token || !secret || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
};

const ghHeaders = (token) => ({
  Authorization: `Bearer ${token}`,
  Accept: "application/vnd.github+json",
  "User-Agent": "harsh-atelier-cms",
  "X-GitHub-Api-Version": "2022-11-28",
});

const readRepoFile = async (repoPath, token) => {
  const url = `https://api.github.com/repos/${REPO}/contents/${repoPath}?ref=${BRANCH}`;
  const res = await fetch(url, { headers: ghHeaders(token) });
  if (!res.ok) {
    throw new Error(`GitHub read failed (${res.status}) for ${repoPath}`);
  }
  const payload = await res.json();
  const decoded = Buffer.from(payload.content || "", "base64").toString("utf8");
  return { sha: payload.sha, text: decoded };
};

const writeRepoFile = async (repoPath, base64Content, message, token) => {
  const url = `https://api.github.com/repos/${REPO}/contents/${repoPath}`;
  let sha;
  const existing = await fetch(`${url}?ref=${BRANCH}`, { headers: ghHeaders(token) });
  if (existing.ok) {
    const info = await existing.json();
    sha = info.sha;
  }
  const res = await fetch(url, {
    method: "PUT",
    headers: { ...ghHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      content: base64Content,
      branch: BRANCH,
      ...(sha ? { sha } : {}),
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GitHub commit failed (${res.status}): ${errText}`);
  }
  return res.json();
};

export default async (req, context) => {
  const { adminPassword, githubToken } = getSecrets();
  const configured = Boolean(adminPassword && githubToken);
  const sessionCookie = context.cookies.get(COOKIE_NAME);
  const session = configured ? verifyToken(sessionCookie, adminPassword) : null;

  if (req.method === "GET") {
    if (!configured) {
      return json({ configured: false, authenticated: false });
    }
    if (!session) {
      return json({ configured: true, authenticated: false });
    }
    try {
      const entries = await Promise.all(
        [...ALLOWED_FILES].map(async (name) => {
          const { text } = await readRepoFile(`content/${name}.json`, githubToken);
          return [name, JSON.parse(text)];
        })
      );
      return json({
        configured: true,
        authenticated: true,
        data: Object.fromEntries(entries),
      });
    } catch (err) {
      return json({ error: err.message }, 500);
    }
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  if (!configured) {
    return json(
      { error: "Server environment variables ADMIN_PASSWORD and GITHUB_TOKEN are not set." },
      503
    );
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  if (body.action === "login") {
    const input = Buffer.from(String(body.password || ""));
    const target = Buffer.from(adminPassword);
    if (input.length !== target.length || !crypto.timingSafeEqual(input, target)) {
      return json({ error: "Invalid password" }, 401);
    }
    const token = signToken({ exp: Date.now() + 7 * 24 * 60 * 60 * 1000 }, adminPassword);
    context.cookies.set({
      name: COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: true,
      sameSite: "Lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    return json({ ok: true });
  }

  if (body.action === "logout") {
    context.cookies.delete({ name: COOKIE_NAME, path: "/" });
    return json({ ok: true });
  }

  if (!session) {
    return json({ error: "Unauthorized" }, 401);
  }

  if (body.action === "save") {
    const { file, data, message } = body;
    if (!ALLOWED_FILES.has(file)) {
      return json({ error: "Invalid target file" }, 400);
    }
    try {
      const formatted = JSON.stringify(data, null, 2) + "\n";
      const base64 = Buffer.from(formatted, "utf8").toString("base64");
      const result = await writeRepoFile(
        `content/${file}.json`,
        base64,
        message || `Admin update: ${file}.json`,
        githubToken
      );
      return json({ ok: true, commit: result.commit?.sha });
    } catch (err) {
      return json({ error: err.message }, 500);
    }
  }

  if (body.action === "upload") {
    const safeName = String(body.filename || "")
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, "-");
    if (!/\.(png|jpg|jpeg|webp)$/.test(safeName)) {
      return json({ error: "Only PNG, JPG, JPEG, or WEBP files are allowed." }, 400);
    }
    const base64 = String(body.base64 || "").replace(/^data:image\/\w+;base64,/, "");
    if (!base64 || base64.length > 4_000_000) {
      return json({ error: "Image missing or too large (max ~3MB)." }, 400);
    }
    try {
      await writeRepoFile(
        `src/assets/uploads/${safeName}`,
        base64,
        `Admin upload image: ${safeName}`,
        githubToken
      );
      return json({ ok: true, path: `/assets/uploads/${safeName}` });
    } catch (err) {
      return json({ error: err.message }, 500);
    }
  }

  return json({ error: "Unknown action" }, 400);
};

export const config = {
  path: "/api/cms",
};
