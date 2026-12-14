export async function requestPartnerMatching({ supabase, bookingId }) {
  if (!supabase || !bookingId) throw new Error("A valid Customer session and booking ID are required for Partner matching.");
  const { data, error } = await supabase.functions.invoke("taskbuddy-booking-dispatch", {
    body: { booking_id: bookingId }
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.message || data.error);
  return {
    matchedCount: Number(data?.matched_count || 0),
    message: data?.message || (Number(data?.matched_count || 0) + " matching Partners notified."),
    raw: data
  };
}
