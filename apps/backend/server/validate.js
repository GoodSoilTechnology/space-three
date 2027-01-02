export function validateMeetup(data = {}) {
  for (const field of ["title", "description", "location"]) {
    const value = data[field];
    const max = field === "description" ? 2000 : 200;
    if (typeof value !== "string" || !value.trim() || value.length > max) {
      return "Enter a " + field + " of up to " + max + " characters.";
    }
  }
  const { capacity, category_id, meetup_date } = data;
  if (!Number.isInteger(capacity) || capacity < 2 || capacity > 5) {
    return "Choose 2–5 people including the host.";
  }
  if (
  !Number.isSafeInteger(category_id) ||
  category_id < 1 ||
  category_id > 2147483647
) {
  return "Select a category.";
}
  const date = new Date(meetup_date);
  if (!(date > new Date()) || date.toISOString() !== meetup_date) {
    return "Choose a valid future date and time.";
  }
}
