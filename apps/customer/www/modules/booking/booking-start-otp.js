export async function generateCustomerBookingStartOtp({supabase,bookingId}) {
  if(!supabase||!bookingId)throw new Error("A valid booking is required.");
  const {data,error}=await supabase.functions.invoke("taskbuddy-booking-start",{
    body:{action:"generate",booking_id:bookingId}
  });
  if(error)throw error;
  if(!data?.success||!/^\d{6}$/.test(String(data?.code||"")))throw new Error(data?.error||"Work-start OTP could not be generated.");
  return {code:String(data.code),expiresInSeconds:Number(data.expires_in_seconds||600),message:data.message||"Share this code only when the assigned Partner is at your service location and ready to begin."};
}
