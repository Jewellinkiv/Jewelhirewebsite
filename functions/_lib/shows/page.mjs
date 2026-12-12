import { shows, times, availableDays, dayLabel } from "./calendar.mjs";
import { name, origin, accent, logo, demo, pitch } from "./brand.mjs";

function listing(show, now) {
  const days = availableDays(show, now);
  const date = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).formatRange(new Date(show.start), new Date(show.end));
  return `<article id="${show.id}">
   <div class="show-logo"><img src="/marketing/assets/show-logos/${show.logo}" alt=""></div>
   <div class="details"><div class="date">${date}</div><h2>${show.name}</h2><p>${show.city}${show.venue ? " &nbsp;·&nbsp; " + show.venue : ""}</p>
   <a href="${show.url}" target="_blank" rel="noopener">Show details <span aria-hidden="true">↗</span></a></div>
   ${
     days.length
       ? `<button type="button" aria-haspopup="dialog" aria-label="Request an appointment at ${show.name}">Request an appointment <span aria-hidden="true">→</span></button>
   <template>${days.map((day) => `<option value="${day}">${dayLabel(day)}</option>`).join("")}</template>`
       : "<small>Show ended</small>"
   }
 </article>`;
}

// A faceted round cut drawn from concentric rings of vertices.
function gem() {
  const point = (r, i) =>
    [Math.cos((i * Math.PI) / 16) * r, Math.sin((i * Math.PI) / 16) * r]
      .map((v) => v.toFixed(2))
      .join(",");
  const facets = Array.from({ length: 16 }, (_, n) => {
    const i = n * 2;
    return `<path d="M${point(143, i)} L${point(143, i + 1)} ${point(143, i + 2)} ${point(107, i + 1)} Z M${point(143, i)} L${point(107, i - 1)} ${point(78, i)} ${point(107, i + 1)} Z M${point(78, i)} L${point(78, i + 2)} ${point(107, i + 1)} Z" fill="url(#light)" fill-opacity="${n % 3 === 0 ? ".65" : ".25"}"/>`;
  }).join("");
  return `<svg aria-hidden="true" viewBox="-220 -185 440 370"><defs><linearGradient id="light" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".7"/><stop offset=".55" stop-color="#96b8ed" stop-opacity=".12"/><stop offset="1" stop-color="#cce7ff" stop-opacity=".55"/></linearGradient></defs>
 <g fill="none" stroke="#e3efff" stroke-width=".85"><circle r="170" stroke-opacity=".3"/><circle r="161" stroke-dasharray="1 6"/>${facets}
 <ellipse rx="216" ry="66" transform="rotate(-32)" stroke="#f0d196"/><circle cx="183" cy="-114" r="5" fill="#f0d196" stroke="none"/></g></svg>`;
}

export function schedule(now = new Date()) {
  const html = `<!doctype html>
 <html lang="en"><head>
 <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
 <title>2027 Trade Shows &amp; Appointments | ${name}</title>
 <meta name="description" content="Find ${name} at 2027 jewelry trade shows and request a one-on-one appointment with our team.">
 <link rel="canonical" href="${origin}/shows">
 <link rel="stylesheet" href="/marketing/assets/shows-2027.css?v=logos">
 <script defer src="/marketing/assets/shows-2027.js?v=logos"></script>
 </head><body style="--accent:${accent}">
 <header><div class="wrap"><a href="/" class="brand"><img src="${logo}" alt="${name} home"></a>
 <nav><a href="/">Home</a><a href="${demo}">Explore ${name} <span aria-hidden="true">→</span></a></nav></div></header>
 <main><section class="hero"><div class="wrap"><div>
 <strong>2027 trade shows</strong><h1>Meet the Team in person.</h1>
 <p>${pitch} Choose a show below to request a one-on-one appointment.</p>
 </div>${gem()}</div></section>
 <div class="wrap"><noscript>Please enable JavaScript to request an appointment or email support@jewellink.com.</noscript>
 ${shows.map((show) => listing(show, now)).join("")}
 <footer>Can’t make a show? <a href="${demo}">Explore ${name} online →</a></footer></div></main>
 <dialog aria-labelledby="title" aria-describedby="place">
 <button type="button" class="close" aria-label="Close">×</button>
 <div class="request-heading"><strong>2027 appointment request</strong><div class="show-logo"></div></div><h2 id="title"></h2><p id="place"></p>
 <form method="post" action="/api/show-appointment">
 <div class="pair"><label>Preferred day<select name="day" required></select></label>
 <label>Local time<select name="time" required>${times.map((t) => "<option>" + t + "</option>").join("")}</select></label></div>
 <div class="pair"><label>Your name<input name="name" autocomplete="name" required maxlength="150" pattern=".*\\S.*"></label>
 <label>Store or company<input name="company" autocomplete="organization" required maxlength="180" pattern=".*\\S.*"></label></div>
 <div class="pair"><label>Email<input type="email" name="email" autocomplete="email" required maxlength="254"></label>
 <label>Phone (optional)<input type="tel" name="phone" autocomplete="tel" maxlength="80"></label></div>
 <label>What would you like to discuss? (optional)<textarea name="notes" maxlength="800" rows="2"></textarea></label>
 <label hidden>Leave blank<input name="website" tabindex="-1" autocomplete="off"></label>
 <p>We’ll email you to confirm availability, time and meeting location.</p>
 <div role="alert"></div>
 <button type="submit">Send appointment request</button>
 </form>
 <section hidden tabindex="-1" class="success"><h3>Request received</h3><p></p><button type="button">Done</button></section>
 </dialog></body></html>`;
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    },
  });
}
