import { appointment } from "../_lib/shows/appointment.mjs";
export function onRequestPost({ request, env }) {
  return appointment(request, env);
}
