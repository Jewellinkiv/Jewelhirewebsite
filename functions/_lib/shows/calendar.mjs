// Dates are organizer event dates. Appointments require team confirmation.
const centurion = "https://centurionjewelry.com/show-schedule/";
const rjo =
  "https://www.rjomembers.com/retailers/benefitsservices/buying-shows";
const leading = "https://leadingjewelersguild.org/events/";
const ijo = "https://www.ijo.com/events";
export const shows = [
  {
    id: "centurion-arizona",
    logo: "centurion.webp",
    name: "Centurion Arizona",
    city: "Phoenix, AZ",
    venue: "Arizona Biltmore",
    start: "2027-01-31",
    end: "2027-02-02",
    zone: "America/Phoenix",
    url: centurion,
  },
  {
    id: "rjo-winter",
    logo: "rjo.svg",
    name: "RJO Winter Buying Show",
    city: "Grapevine, TX",
    venue: "Gaylord Texan",
    start: "2027-02-19",
    end: "2027-02-22",
    zone: "America/Chicago",
    url: rjo,
  },
  {
    id: "leading-spring",
    logo: "leading.png",
    name: "Leading Jewelers Guild Spring Show",
    city: "Sarasota, FL",
    start: "2027-03-01",
    end: "2027-03-05",
    zone: "America/New_York",
    url: leading,
  },
  {
    id: "ijo-spring",
    logo: "ijo.svg",
    name: "IJO Spring Conference",
    city: "Charlotte, NC",
    venue: "Charlotte Convention Center",
    start: "2027-03-06",
    end: "2027-03-09",
    zone: "America/New_York",
    url: ijo,
  },
  {
    id: "luxury",
    logo: "luxury.png",
    name: "Luxury at JCK",
    city: "Las Vegas, NV",
    venue: "The Venetian",
    start: "2027-06-02",
    end: "2027-06-07",
    zone: "America/Los_Angeles",
    url: "https://luxury.jckonline.com/en-us.html",
  },
  {
    id: "jck",
    logo: "jck.png",
    name: "JCK Las Vegas",
    city: "Las Vegas, NV",
    venue: "The Venetian Expo",
    start: "2027-06-04",
    end: "2027-06-07",
    zone: "America/Los_Angeles",
    url: "https://lasvegas.jckonline.com/en-us/attendee-resources.html",
  },
  {
    id: "leading-summer",
    logo: "leading.png",
    name: "Leading Jewelers Guild Summer Show",
    city: "Irvine, CA",
    start: "2027-07-09",
    end: "2027-07-13",
    zone: "America/Los_Angeles",
    url: leading,
  },
  {
    id: "rjo-summer",
    logo: "rjo.svg",
    name: "RJO Summer Buying Show",
    city: "Kansas City, MO",
    venue: "Kansas City Convention Center",
    start: "2027-07-23",
    end: "2027-07-26",
    zone: "America/Chicago",
    url: rjo,
  },
  {
    id: "ijo-summer",
    logo: "ijo.svg",
    name: "IJO Summer Conference",
    city: "National Harbor, MD",
    venue: "Gaylord National Resort",
    start: "2027-07-24",
    end: "2027-07-27",
    zone: "America/New_York",
    url: ijo,
  },
  {
    id: "centurion-summer",
    logo: "centurion.webp",
    name: "Centurion Summer",
    city: "Orlando, FL",
    venue: "The Ritz-Carlton Orlando, Grande Lakes",
    start: "2027-08-29",
    end: "2027-08-31",
    zone: "America/New_York",
    url: "https://centurionjewelry.com/summer/",
  },
];
export const times = ["Flexible", "Morning", "Afternoon"];
export function availableDays(show, now) {
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: show.zone,
  }).format(now);
  const days = [];
  for (
    let day = new Date(show.start);
    day <= new Date(show.end);
    day.setUTCDate(day.getUTCDate() + 1)
  ) {
    const iso = day.toISOString().slice(0, 10);
    if (iso >= today) days.push(iso);
  }
  return days;
}
export function dayLabel(iso) {
  return new Date(iso).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}
