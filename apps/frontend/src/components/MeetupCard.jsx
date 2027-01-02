import React from "react";
import { MapPin, Users, CalendarDays } from "lucide-react";

const format = new Intl.DateTimeFormat("en-US", {
  weekday: "short", month: "short", day: "numeric", hour: "numeric",
  minute: "2-digit", timeZoneName: "short", timeZone: "America/New_York"
});

export default function MeetupCard({ meetup, onEdit }) {
  return <article>
    <span className={"category cat" + meetup.category_id}>{meetup.category}</span>
    <h2>{meetup.title}</h2>
    <p>{meetup.description}</p>
    <time dateTime={meetup.meetup_date}><CalendarDays/>{format.format(new Date(meetup.meetup_date))}</time>
    <div><MapPin/>{meetup.location}</div>
    <div><Users/>{meetup.capacity} people including host</div>
  
  {onEdit && (
  <button type="button" onClick={onEdit}>
    Edit meetup
  </button>
)}
  </article>;
}
