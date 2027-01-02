import React, { useEffect, useState } from "react";
import { MapPin, Plus } from "lucide-react";
import { fetchMeetups, request } from "./api/meetups";
import MeetupCard from "./components/MeetupCard";
import MeetupForm from "./components/MeetupForm";

export default function App() {
  const [meetups, setMeetups] = useState(null);
  const [categories, setCategories] = useState([]);
  const [canCreate, setCanCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);

  function load(searchText = search) {
    Promise.all([fetchMeetups(searchText), request("health")])
      .then(([rows, health]) => {
        setMeetups(rows);
        setCanCreate(health.canCreate);
        setError(false);
      })
      .catch(() => setError(true));
      request("categories")
        .then((rows) => setCategories(rows))
        .catch(() => setCategories([]));
  }

  useEffect(() => {
    load(search);
  }, [search]);

  return (
    <>
      <header>
        <nav>
          <a href="/" className="brand">
            <svg width="40" height="36" viewBox="0 0 40 36" aria-hidden="true">
              <circle cx="12" cy="23" r="11" fill="#267056" />
              <circle cx="28" cy="23" r="11" fill="#d87a45" />
              <circle cx="20" cy="11" r="11" fill="#99af71" />
            </svg>
            Space Three
          </a>
          {canCreate && !creating && !editing && (
            <button onClick={() => setCreating(true)}>
              <Plus size={18} />
              Create meetup
            </button>
          )}
        </nav>
      </header>
      <main>
        {creating || editing ? (
  <MeetupForm
    key={editing?.id ?? "create"}
    meetup={editing}
    onCancel={() => {
      setCreating(false);
      setEditing(null);
    }}
    onSaved={() => {
      setCreating(false);
      setEditing(null);
      load();
    }}
  />
) : (
          <>


            <div className="city">
              <MapPin size={17} /> Columbus, Ohio
            </div>
            <h1>Small group meetups</h1>
            <p>
              Meet up with 2–5 people to talk, learn, or make something
              together.
            </p>
            {categories.length > 0 && (
  <div className="category-summary">
    <h2>Meetups by category</h2>
    <ul>
      {categories.map((category) => (
        <li key={category.id} className={`category cat${category.id}`}>
          {category.name} ({category.meetup_count})
        </li>
      ))}
    </ul>
  </div>
)}
            <div className="search-container">
              <label htmlFor="meetup-search">
                Search meetups by topic
              </label>

              <input
                id="meetup-search"
                type="search"
                placeholder="Search titles and descriptions..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />

              <button
                type="button"
                onClick={() => setSearch("")}
              >
                Clear search
              </button>
            </div>
            {error ? (
              <p role="alert">
                Couldn’t load meetups. Please refresh the page.
              </p>
            ) : !meetups ? (
              <p role="status">Loading meetups…</p>
            ) : (
              <section aria-label="Meetups">
                {meetups.length > 0 ? (
                  meetups.map((meetup) => (
                    <MeetupCard
  key={meetup.id}
  meetup={meetup}
  onEdit={
    canCreate
      ? () => setEditing(meetup)
      : undefined
  }
/>
                  ))
                ) : search.trim() ? (
                  <p>
                    No meetups found. Try searching for another topic.
                  </p>
                ) : (
                  <p>No meetups available right now.</p>
                )}
              </section>
            )}
            <footer>
              Sample meetups for Color Coded Labs. These gatherings are
              fictional.
            </footer>
          </>
        )}
      </main>
    </>
  );
}
