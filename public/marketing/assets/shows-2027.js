const dialog = document.querySelector("dialog");
const form = dialog.querySelector("form");
const submit = form.querySelector("[type=submit]");
const success = dialog.querySelector(".success");
const error = form.querySelector("[role=alert]");
let show, submissionId;
function closeDialog() {
  if (!submit.disabled) dialog.close();
}
dialog.querySelector(".close").onclick = closeDialog;
success.querySelector("button").onclick = closeDialog;
dialog.oncancel = (event) => {
  if (submit.disabled) event.preventDefault();
};
for (const row of document.querySelectorAll("article")) {
  const button = row.querySelector("button");
  if (!button) continue;
  button.onclick = () => {
    if (show !== row.id || success.hidden === false) {
      submissionId = crypto.randomUUID();
      form.reset();
      form.elements.day.replaceChildren(
        row.querySelector("template").content.cloneNode(true),
      );
    }
    show = row.id;
    dialog.querySelector(".show-logo").replaceChildren(
      row.querySelector(".show-logo img").cloneNode(),
    );
    dialog.querySelector("#title").textContent =
      row.querySelector("h2").textContent;
    dialog.querySelector("#place").textContent =
      row.querySelector("p").textContent;
    error.textContent = "";
    form.hidden = false;
    success.hidden = true;
    dialog.showModal();
    dialog.scrollTop = 0;
  };
}
form.onsubmit = async (event) => {
  event.preventDefault();
  if (submit.disabled) return;
  const data = Object.fromEntries(new FormData(form));
  const params = new URLSearchParams(location.search);
  for (const key of [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
  ])
    data[key] = (params.get(key) || "").slice(0, 120);
  submit.disabled = true;
  submit.textContent = "Sending…";
  error.textContent = "";
  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, show, submissionId }),
      signal: AbortSignal.timeout(30000),
    });
    const result = await response.json();
    if (!response.ok || result.ok !== true) {
      error.textContent =
        result.message || "Please check your request and retry.";
      return;
    }
    success.querySelector("p").textContent =
      "We’ll email you at " +
      data.email +
      " to confirm a time and place for " +
      form.elements.day.selectedOptions[0].textContent +
      ".";
    form.reset();
    form.hidden = true;
    success.hidden = false;
    success.focus();
  } catch {
    error.textContent =
      "We couldn’t confirm receipt. Please retry or email support@jewellink.com.";
  } finally {
    submit.disabled = false;
    submit.textContent = "Send appointment request";
  }
};
