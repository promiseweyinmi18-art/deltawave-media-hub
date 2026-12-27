function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

const SUPABASE_URL = "https://nvayuktkxenfxbtsyiat.supabase.co";
const SUPABASE_KEY = "sb_publishable_EKZJrQrmsJCYM_n8TJgLsw_Jt_Wj8AK";
const OWNER_EMAIL = "fawkfaken@gmail.com";
const SENDER = "DeltaWave Media Hub <onboarding@resend.dev>";
const SITE_HOST = "deltawave-media-hub.netlify.app";

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

export default async function handler(request) {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).hostname !== SITE_HOST) return json({ error: "Origin not allowed" }, 403);
    } catch {
      return json({ error: "Invalid origin" }, 403);
    }
  }

  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return json({ error: "Sign-in required" }, 401);

  const authResponse = await fetch(SUPABASE_URL + "/auth/v1/user", {
    headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + token }
  });
  if (!authResponse.ok) return json({ error: "Your session could not be verified" }, 401);
  const user = await authResponse.json();

  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Invalid request body" }, 400);
  }

  const type = payload?.type;
  let subject;
  let details;

  if (type === "admin_request") {
    subject = "New administrator access request";
    details = [
      "<p><b>Account:</b> " + escapeHtml(user.email || "Unknown") + "</p>",
      "<p><b>Reason:</b><br>" + escapeHtml(String(payload.reason || "No reason provided").slice(0, 1000)).replace(/\n/g, "<br>") + "</p>"
    ].join("");
  } else if (type === "pending_comment") {
    subject = "New reader comment awaiting moderation";
    details = [
      "<p><b>Reader:</b> " + escapeHtml(user.email || "Unknown") + "</p>",
      "<p><b>Story ID:</b> " + escapeHtml(String(payload.postId || "Not supplied").slice(0, 100)) + "</p>",
      "<p><b>Comment:</b><br>" + escapeHtml(String(payload.comment || "").slice(0, 3000)).replace(/\n/g, "<br>") + "</p>"
    ].join("");
  } else if (type === "story_published") {
    const adminResponse = await fetch(
      SUPABASE_URL + "/rest/v1/admin_users?user_id=eq." + encodeURIComponent(user.id) + "&select=user_id",
      { headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + token } }
    );
    if (!adminResponse.ok) return json({ error: "Administrator access required" }, 403);
    const admins = await adminResponse.json();
    if (!Array.isArray(admins) || admins.length === 0) return json({ error: "Administrator access required" }, 403);
    subject = "A new story has been published on DeltaWave";
    details = "<p><b>Headline:</b> " + escapeHtml(String(payload.title || "Untitled story").slice(0, 180)) + "</p>";
  } else {
    return json({ error: "Unsupported notification type" }, 400);
  }

  const apiKey = Netlify.env.get("RESEND_API_KEY");
  if (!apiKey) return json({ error: "Email service is not configured for Netlify Functions" }, 503);

  const emailResponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + apiKey,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: SENDER,
      to: [OWNER_EMAIL],
      subject,
      html: "<div style=\"font-family:Arial,sans-serif;line-height:1.6;color:#172b4d\"><h2>DeltaWave Media Hub</h2>" + details + "<p style=\"color:#667085;font-size:12px\">Automated newsroom notification.</p></div>"
    })
  });

  const result = await emailResponse.json().catch(() => ({}));
  if (!emailResponse.ok) {
    console.error("Resend send failed:", emailResponse.status, result);
    return json({ error: "Resend could not send the notification. Check the sender and API key configuration." }, 502);
  }
  return json({ ok: true, id: result.id || null });
}
