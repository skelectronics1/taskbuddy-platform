export async function verifyPartnerBookingStartOtp({supabase,bookingId,code}) {
  if(!supabase||!bookingId)throw new Error("A valid assigned booking is required.");
  const normalized=String(code||"").trim();
  if(!/^\d{6}$/.test(normalized))throw new Error("Enter the Customer's 6-digit work-start OTP.");
  const {data,error}=await supabase.functions.invoke("taskbuddy-booking-start",{
    body:{action:"verify",booking_id:bookingId,code:normalized}
  });
  if(error)throw error;
  if(!data?.success)throw new Error(data?.error||"Customer work-start OTP could not be verified.");
  return data;
}
