import React, { useEffect, useState } from "react";
import { request } from "../api/meetups";

function toLocalDateTime(value) {
  const date = new Date(value);
  const pad = number => String(number).padStart(2, "0");

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function MeetupForm({
  onCancel,
  onSaved,
  meetup = null
}) {
  const isEditing = Boolean(meetup);

  const initialDate = isEditing
    ? toLocalDateTime(meetup.meetup_date)
    : "";

  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState(
    meetup ? String(meetup.category_id) : ""
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    request("categories")
      .then(setCategories)
      .catch(() => setError("Couldn’t load categories."));
  }, []);

  async function submit(event) {
    event.preventDefault();

    const fields = Object.fromEntries(
      new FormData(event.currentTarget)
    );

    setSaving(true);
    setError("");

    try {
      const data = {
        ...fields,
        capacity: Number(fields.capacity),
        category_id: Number(fields.category_id),
        meetup_date:
          isEditing && fields.meetup_date === initialDate
            ? meetup.meetup_date
            : new Date(fields.meetup_date).toISOString()
      };

      if (isEditing) {
        await request(`meetups/${meetup.id}`, data, "PUT");
      } else {
        await request("meetups", data);
      }

      onSaved();

    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <h1>{isEditing ? "Edit meetup" : "Create meetup"}</h1>

      <label>
        Title
        <input
          name="title"
          defaultValue={meetup?.title ?? ""}
          maxLength={200}
          required
        />
      </label>

      <label>
        Description
        <textarea
          name="description"
          defaultValue={meetup?.description ?? ""}
          rows={3}
          maxLength={2000}
          required
        />
      </label>

      <label>
        Public venue in Columbus
        <input
          name="location"
          defaultValue={meetup?.location ?? ""}
          maxLength={200}
          required
        />
      </label>

      <label>
        Date and time (your local time)
        <input
          name="meetup_date"
          type="datetime-local"
          defaultValue={initialDate}
          required
        />
      </label>

      <label>
        Category
        <select
          name="category_id"
          value={categoryId}
          onChange={event => setCategoryId(event.target.value)}
          required
        >
          <option value="">Choose a category</option>

          {categories.map(category => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </label>

      <label>
        Group size including you
        <select
          name="capacity"
          defaultValue={meetup?.capacity ?? 2}
        >
          {[2, 3, 4, 5].map(size => (
            <option key={size}>{size}</option>
          ))}
        </select>
      </label>

      {error && <p role="alert">{error}</p>}

      <div>
        <button disabled={saving || !categories.length}>
          {isEditing ? "Save changes" : "Create meetup"}
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}