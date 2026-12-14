export function validateCustomerBooking({ selectedCategory, task, address, date, time, today = new Date() }) {
  if (!selectedCategory) return "Please select an active service.";
  if (!task || task.trim().length < 10) return "Describe the work in at least 10 characters.";
  if (!address || !/(?:^|\D)[1-9][0-9]{5}(?:\D|$)/.test(address)) return "Enter the complete service address with its 6-digit PIN code.";
  if (!date || !time) return "Choose a preferred date and time.";
  const localToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const chosen = new Date(date + "T00:00:00");
  if (Number.isNaN(chosen.getTime()) || chosen < localToday) return "Choose today or a future date.";
  return null;
}
