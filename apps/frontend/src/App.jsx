import React, { useEffect, useState } from "react";
import { MapPin, Plus } from "lucide-react";
import { request } from "./api/meetups";
import MeetupCard from "./components/MeetupCard";
import MeetupForm from "./components/MeetupForm";

export default function App() {
  const [meetups, setMeetups] = useState(null);
  const [canCreate, setCanCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("soonest");
  const [category, setCategory] = useState("");

  async function loadMeetups(searchText = search) {
    try {
      const params = new URLSearchParams();
      params.set("sort", sort);
      params.set("q", search);
      params.set("category", category);

      const trimmedSearch = searchText.trim();
      if (trimmedSearch) {
        params.set("q", trimmedSearch);
      }

      const [response, health] = await Promise.all([
        fetch(`/api/meetups?${params.toString()}`),
        request("health"),
      ]);

      if (!response.ok) {
        throw new Error("Failed to load meetups");
      }

      const data = await response.json();
      setMeetups(data);
      setCanCreate(health.canCreate);
      setError(false);
    } catch (error) {
      console.error(error);
      setError(true);
    }
  }

  useEffect(() => {
    loadMeetups(search);
  }, [search, sort, category]);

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
            <button onClick={() => setCreating(true)}>
              <Plus size={18} />
              Create meetup
            </button>
          )}
        </nav>
      </header>
      <main>
        {creating ? (
          <MeetupForm
            onCancel={() => setCreating(false)}
            onCreated={() => {
              setCreating(false);
              loadMeetups();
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
            <div className="sort-container">
              <label htmlFor="meetup-sort">
                Sort meetups by date
              </label>

              <select
                id="meetup-sort"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="soonest">
                  Soonest
                </option>

                <option value="latest">
                  Latest
                </option>
              </select>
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
