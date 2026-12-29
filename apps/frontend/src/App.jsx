import React, { useEffect, useRef, useState } from "react";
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
  const createButtonRef = useRef(null);
  const shouldRestoreFocus = useRef(false);

  function closeForm() {
    shouldRestoreFocus.current = true;
    setCreating(false);
  }
  const [search, setSearch] = useState("");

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
  useEffect(() => {
    if (!creating && shouldRestoreFocus.current && createButtonRef.current) {
      createButtonRef.current.focus();
      shouldRestoreFocus.current = false;
    }
  }, [creating, canCreate]);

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
          {canCreate && !creating && (
            <button ref={createButtonRef} onClick={() => setCreating(true)}>
              <Plus size={18} />
              Create meetup
            </button>
          )}
        </nav>
      </header>
      <main>
        {creating ? (
          <MeetupForm
            onCancel={closeForm}
            onCreated={() => {
              closeForm();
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
            {error ? (
              <p role="alert">
                Couldn’t load meetups. Please refresh the page.
              </p>
            ) : !meetups ? (
              <p role="status">Loading meetups…</p>
            ) : !meetups.length ? (
              <p>No meetups yet.</p>
            ) : (
              <section aria-label="Meetups">
                {meetups.map((row) => (
                  <MeetupCard key={row.id} meetup={row} />
                ))}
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
