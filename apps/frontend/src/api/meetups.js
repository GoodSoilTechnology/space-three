export async function request(path, data, method = "POST") {
  const response = await fetch("/api/" + path, data && {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message);
  return result;
}

export async function fetchMeetups(searchQuery = '') {
  const trimmed = searchQuery.trim();
  const url = trimmed
    ? `/api/meetups?q=${encodeURIComponent(trimmed)}`
    : '/api/meetups';

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Failed to fetch meetups');
  }
  return response.json();
}