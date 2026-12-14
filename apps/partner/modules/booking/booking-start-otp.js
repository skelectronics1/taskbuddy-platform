/** Stage-aware, non-expiring booking OTP adapter. */
export async function verifyPartnerBookingStartOtp({supabase,bookingId,code}) {
  if(!supabase||!bookingId)throw new Error("A valid assigned booking is required.");
  const normalized=String(code||"").trim();
  if(!/^[0-9]{6}$/.test(normalized))throw new Error("Enter the Customer's 6-digit OTP.");
  const {data,error}=await supabase.functions.invoke("taskbuddy-booking-start-v2",{
    body:{action:"verify",booking_id:bookingId,code:normalized}
  });
  if(error)throw error;
  if(!data?.success)throw new Error(data?.error||"Customer OTP could not be verified.");
  return data;
}
export async function getPartnerBookingOtpStatus({supabase,bookingId}) {
  const {data,error}=await supabase.functions.invoke("taskbuddy-booking-start-v2",{
    body:{action:"partner_status",booking_id:bookingId}
  });
  if(error)throw error;
  if(!data?.success)throw new Error(data?.error||"Booking OTP status could not be loaded.");
  return data;
}
