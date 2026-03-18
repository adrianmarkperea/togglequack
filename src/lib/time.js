export function formatDuration(ms) {
  if (ms < 0) ms = 0;
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

export function formatDecimalHours(ms) {
  const hours = ms / 3600000;
  return hours.toFixed(1);
}

export function formatTime(timestamp) {
  const d = new Date(timestamp);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function toDateString(timestamp) {
  const d = new Date(timestamp);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDateHeading(dateStr) {
  const today = toDateString(Date.now());
  const yesterday = toDateString(Date.now() - 86400000);
  if (dateStr === today) return "Today";
  if (dateStr === yesterday) return "Yesterday";
  const [year, month, day] = dateStr.split("-");
  const d = new Date(Number(year), Number(month) - 1, Number(day));
  const weekday = d.toLocaleDateString([], { weekday: "short" });
  const dayNum = d.getDate();
  const month3 = d.toLocaleDateString([], { month: "short" });
  return `${weekday}, ${dayNum} ${month3}`;
}
