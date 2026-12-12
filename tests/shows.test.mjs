import test from "node:test";
import { access } from "node:fs/promises";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { brand, origin } from "../functions/_lib/shows/brand.mjs";
import { shows, availableDays } from "../functions/_lib/shows/calendar.mjs";
import { appointment } from "../functions/_lib/shows/appointment.mjs";
import { schedule } from "../functions/_lib/shows/page.mjs";
const now = new Date("2026-12-12T12:00Z");
const env = {
  SALES_FORCE_ENABLED: "true",
  SALES_FORCE_SIGNING_KEY: crypto.randomUUID(),
};
const base = {
  name: "QA Contact",
  email: "qa@example.com",
  company: "QA Store",
  show: "luxury",
  day: "2027-06-02",
  time: "Morning",
  notes: "Inventory",
  submissionId: crypto.randomUUID(),
  utm_source: "journal",
  secret: "never-forward",
};
function request(overrides = {}, source = origin) {
  return new Request(origin + "/api/show-appointment", {
    method: "POST",
    headers: { origin: source, "Content-Type": "application/json" },
    body: JSON.stringify({ ...base, ...overrides }),
  });
}
test("ten shows publish valid individual requests with signed attribution", async () => {
  const html = await schedule(now).text();
  assert.equal(shows.length, 10);
  assert.equal(new Set(shows.map((s) => s.id)).size, 10);
  assert.equal(html.match(/aria-haspopup="dialog"/g).length, 10);
  for (const show of shows) {
    let calls = 0;
    const result = await appointment(
      request({ show: show.id, day: show.end }),
      env,
      async (url, init) => {
        calls++;
        assert.equal(
          url,
          "https://sales.linkd.com/api/webhooks/websites/" + brand,
        );
        const signature = init.headers["X-Linkd-Signature"];
        const t = signature.split(",")[0].slice(2);
        assert.equal(
          signature,
          "t=" +
            t +
            ",v1=" +
            createHmac("sha256", env.SALES_FORCE_SIGNING_KEY)
              .update(t + "." + init.body)
              .digest("hex"),
        );
        const data = JSON.parse(init.body);
        assert.equal(data.form, "2027 " + show.name + " appointment request");
        assert.equal(data.fields.Date, show.end);
        assert.match(data.fields["Preferred time"], /Morning/);
        assert.equal(
          data.pageUrl,
          origin + "/shows?utm_source=journal#" + show.id,
        );
        assert.match(data.message, /Inventory/);
        assert.ok(!init.body.includes("never-forward"));
        return Response.json({ ok: true, id: crypto.randomUUID() });
      },
      now,
    );
    assert.equal(calls, 1);
    assert.equal(result.status, 200);
  }
});
test("rejects unknown, expired or mismatched dates and invalid contact details before intake", async () => {
  let calls = 0;
  const send = async () => {
    calls++;
  };
  for (const data of [
    { show: "other" },
    { show: "jck" },
    { day: "2027-06-08" },
    { time: "evening" },
    { website: "spam" },
    { name: " " },
    { email: "wrong" },
    { company: "" },
    { submissionId: "" },
    { phone: "123" },
    { notes: "a".repeat(18000) },
  ])
    assert.equal(
      (await appointment(request(data), env, send, now)).status,
      400,
    );
  assert.equal(
    (await appointment(request({}, "https://example.org"), env, send, now))
      .status,
    403,
  );
  assert.equal(
    (await appointment(request(), env, send, new Date("2028-01-01"))).status,
    400,
  );
  assert.equal(calls, 0);
  const az = shows[0];
  assert.deepEqual(availableDays(az, new Date("2027-02-03T06:59Z")), [
    "2027-02-02",
  ]);
  assert.deepEqual(availableDays(az, new Date("2027-02-03T07:00Z")), []);
});
test("disabled, failed and missing receipts never show success, retries keep one ID", async () => {
  assert.equal((await appointment(request(), {}, fetch, now)).status, 503);
  const ids = [];
  for (const response of [
    () => new Response(null, { status: 500 }),
    () => Response.json({ ok: true }),
  ]) {
    assert.equal(
      (
        await appointment(
          request(),
          env,
          async (_, init) => {
            ids.push(JSON.parse(init.body).submissionId);
            return response();
          },
          now,
        )
      ).status,
      503,
    );
  }
  assert.equal(ids.length, 6);
  assert.equal(new Set(ids).size, 1);
});

test("all ten listings display the right local organizer logo", async () => {
  const html = await schedule(now).text();
  const logos = {
    centurion: "centurion.webp",
    rjo: "rjo.svg",
    ijo: "ijo.svg",
    leading: "leading.png",
    jck: "jck.png",
    luxury: "luxury.png",
  };
  for (const show of shows) {
    const file = logos[show.id.split("-")[0]];
    const listing = html.split(`<article id="${show.id}">`)[1].split("</article>")[0];
    assert.ok(listing.includes(`src="/marketing/assets/show-logos/${file}"`));
    await access(new URL(`../public/marketing/assets/show-logos/${file}`, import.meta.url));
  }
});
