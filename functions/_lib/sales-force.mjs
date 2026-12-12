// Signed, server-only website intake.
const encoder = new TextEncoder();
const hex = (bytes) =>
  Array.from(new Uint8Array(bytes), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
export async function deliverIntake(env, brand, payload, send = fetch) {
  if (env.SALES_FORCE_ENABLED !== "true") return { enabled: false };
  const secret = env.SALES_FORCE_SIGNING_KEY;
  if (typeof secret !== "string" || secret.length < 24)
    throw new Error("Sales Force signing key is missing");
  // Deliberately fixed destination: configuration cannot redirect retailer data.
  const destination = `https://sales.linkd.com/api/webhooks/websites/${brand}`;
  if (!["jewelhire"].includes(brand)) throw new Error("Unsupported brand");
  const raw = JSON.stringify(payload);
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  for (let attempt = 0; attempt < 3; attempt++) {
    const t = String(Math.floor(Date.now() / 1000));
    const signature = hex(
      await crypto.subtle.sign("HMAC", key, encoder.encode(`${t}.${raw}`)),
    );
    try {
      const result = await send(destination, {
        method: "POST",
        // Cloudflare supports manual/follow only; never forward signed data to a redirect.
        redirect: "manual",
        headers: {
          "Content-Type": "application/json",
          "X-Linkd-Signature": `t=${t},v1=${signature}`,
        },
        body: raw,
        signal: AbortSignal.timeout(8000),
      });
      if (result.ok) return { enabled: true };
      if (result.status < 500 && result.status !== 429)
        throw new Error("Sales Force rejected the submission");
    } catch (error) {
      if (attempt === 2)
        throw new Error("Sales Force could not confirm receipt");
    }
  }
  throw new Error("Sales Force could not confirm receipt");
}
