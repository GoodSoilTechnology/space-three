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
  // added
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);

// replaced function load () + useEffect(load, [])
useEffect(() => {
  let ignore = false;

  const params = new URLSearchParams();

  if (selectedCategory) {
    params.set("category_id", selectedCategory);
  }

  const path = params.size
    ? `meetups?${params.toString()}`
    : "meetups";

  setError(false);
  setMeetups(null);

  Promise.all([
    request(path),
    request("health"),
    request("categories")
  ])
    .then(([rows, health, categoryRows]) => {
      if (ignore) return;

      setMeetups(rows);
      setCanCreate(health.canCreate);
      setCategories(categoryRows);
    })
    .catch(() => {
      if (!ignore) setError(true);
    });

  return () => {
    ignore = true;
  };
}, [selectedCategory, refreshCount]);

  return <>
    <header><nav>
      <a href="/" className="brand">
        <svg width="40" height="36" viewBox="0 0 40 36" aria-hidden="true">
          <circle cx="12" cy="23" r="11" fill="#267056"/>
          <circle cx="28" cy="23" r="11" fill="#d87a45"/>
          <circle cx="20" cy="11" r="11" fill="#99af71"/>
        </svg>
        Space Three
      </a>
      {canCreate && !creating && <button onClick={() => setCreating(true)}><Plus size={18}/>Create meetup</button>}
    </nav></header>
    <main>
      {creating ? (
  <MeetupForm
    onCancel={() => setCreating(false)}
    onCreated={() => {
      setCreating(false);
      setRefreshCount(count => count + 1);
    }}
  />
) :
        <>
          <div className="city"><MapPin size={17}/> Columbus, Ohio</div>
          <h1>Small group meetups</h1>
          <p>Meet up with 2–5 people to talk, learn, or make something together.</p>

          <div className="category-filter">
  <label htmlFor="category-filter">Category</label>

  <select
    id="category-filter"
    value={selectedCategory}
    onChange={(event) =>
      setSelectedCategory(event.target.value)
    }
  >
    <option value="">All categories</option>

    {categories.map(category => (
      <option key={category.id} value={category.id}>
        {category.name}
      </option>
    ))}
  </select>
</div>

          {error ? <p role="alert">Couldn’t load meetups. Please refresh the page.</p> :
            !meetups ? <p role="status">Loading meetups…</p> :
            !meetups.length ? <p>No meetups yet.</p> :
            <section aria-label="Meetups">{meetups.map(row => <MeetupCard key={row.id} meetup={row}/>)}</section>}
          <footer>Sample meetups for Color Coded Labs. These gatherings are fictional.</footer>
        </>}
    </main>
  </>;
}
