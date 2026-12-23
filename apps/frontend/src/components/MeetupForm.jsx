import React, { useEffect, useRef, useState } from "react";
import { request } from "../api/meetups";

export default function MeetupForm({ onCancel, onCreated }) {
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const titleRef = useRef(null);

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  useEffect(() => {
    request("categories")
      .then(setCategories)
      .catch(() => setError("Couldn’t load categories."));
  }, []);

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    try {
      await request("meetups", {
        ...fields,
        capacity: Number(fields.capacity),
        category_id: Number(fields.category_id),
        meetup_date: new Date(fields.meetup_date).toISOString()
      });
      onCreated();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return <form onSubmit={submit}>
    <h1>Create meetup</h1>
    <label>Title<input ref={titleRef} name="title" maxLength={200} required/></label>
    <label>Description<textarea name="description" rows={3} maxLength={2000} required/></label>
    <label>Public venue in Columbus<input name="location" maxLength={200} required/></label>
    <label>Date and time (your local time)<input name="meetup_date" type="datetime-local" required/></label>
    <label>Category<select name="category_id" required>
      <option value="">Choose a category</option>
      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select></label>
    <label>Group size including you<select name="capacity">
      {[2,3,4,5].map(size => <option key={size}>{size}</option>)}
    </select></label>
    {error && <p role="alert">{error}</p>}
    <div><button disabled={saving}>Create meetup</button>
      <button type="button" disabled={saving} onClick={onCancel}>Cancel</button></div>
  </form>;
}
