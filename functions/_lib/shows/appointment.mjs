import { shows, times, availableDays, dayLabel } from "./calendar.mjs";
import { brand, origin } from "./brand.mjs";
import { deliverIntake } from "../sales-force.mjs";

function reply(status, message) {
  return Response.json(
    { ok: status === 200, message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
async function readBody(request) {
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let body = "",
    size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 16384) {
      void reader.cancel();
      throw new Error("Too large");
    }
    body += decoder.decode(value, { stream: true });
  }
  return JSON.parse(body + decoder.decode());
}
export async function appointment(
  request,
  env,
  send = fetch,
  now = new Date(),
) {
  if (request.method !== "POST") return reply(405, "Use the appointment form.");
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return reply(403, "Please reload the show page.");
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return reply(415, "Use the appointment form.");
  let data;
  try {
    data = await readBody(request);
  } catch {
    return reply(400, "Please check the form and try again.");
  }
  const field = (key, max) =>
    typeof data?.[key] === "string" && data[key].length <= max
      ? data[key].trim()
      : "";
  const show = shows.find((s) => s.id === data?.show);
  const day = field("day", 10),
    time = field("time", 16);
  if (!show || !availableDays(show, now).includes(day) || !times.includes(time))
    return reply(
      400,
      "Please refresh the schedule and select an available show date.",
    );
  const name = field("name", 150),
    company = field("company", 180),
    email = field("email", 254).toLowerCase(),
    phone = field("phone", 80),
    notes = field("notes", 800);
  const id = field("submissionId", 36);
  if (
    data.website ||
    !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id) ||
    !name ||
    !company ||
    /[\r\n]/.test(name + company + phone) ||
    !/^(?!\.)(?!.*\.\.)[a-z0-9_'+.\-]*[a-z0-9_+\-]@([a-z0-9][a-z0-9\-]*\.)+[a-z]{2,}$/i.test(
      email,
    ) ||
    (data.notes != null &&
      (typeof data.notes !== "string" || data.notes.length > 800)) ||
    (data.phone != null &&
      (typeof data.phone !== "string" || data.phone.length > 80)) ||
    (phone && phone.replace(/\D/g, "").length < 7)
  )
    return reply(400, "Please check your name, store, email and phone number.");
  const page = new URL("/shows", origin);
  const tracking = {};
  for (const key of [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
  ]) {
    const value = field(key, 120);
    if (value) {
      page.searchParams.set(key, value);
      tracking[key] = value;
    }
  }
  if (page.href.length > 1840) page.search = "";
  page.hash = show.id;
  const payload = {
    submissionId: "shows-2027-" + show.id + "-" + id,
    form: "2027 " + show.name + " appointment request",
    name,
    company,
    email,
    phone,
    pageUrl: page.href,
    tracking,
    fields: {
      Show: show.name,
      Location: show.city,
      Date: day,
      "Preferred time": time + " (show local time)",
    },
    message: [
      "Requested for " +
        dayLabel(day) +
        ", 2027 in " +
        show.city +
        " · " +
        time +
        " (local time).",
      "Please confirm the meeting time and location.",
      notes,
    ]
      .filter(Boolean)
      .join("\n"),
  };
  try {
    // Accept only a receipt from website intake. A generic 200 is insufficient.
    const result = await deliverIntake(
      env,
      brand,
      payload,
      async (url, init) => {
        const response = await send(url, init);
        if (response.ok) {
          const receipt = await response.json();
          if (receipt?.ok !== true || !receipt.id)
            throw new Error("Missing receipt");
        }
        return response;
      },
    );
    if (result.enabled) return reply(200, "Request received.");
  } catch {
    /* Never echo upstream errors or personal details. */
  }
  return reply(
    503,
    "We couldn’t confirm your request. Please retry or email support@jewellink.com.",
  );
}
