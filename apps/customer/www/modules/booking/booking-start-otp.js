/** Stage-aware, non-expiring booking OTP adapter. */
export async function getCustomerBookingStartOtp({supabase,bookingId}) {
  if(!supabase||!bookingId)throw new Error("A valid booking is required.");
  const {data,error}=await supabase.functions.invoke("taskbuddy-booking-start-v2",{
    body:{action:"customer_code",booking_id:bookingId}
  });
  if(error)throw error;
  if(!data?.success||!/^[0-9]{6}$/.test(String(data?.code||"")))throw new Error(data?.error||"Arrival OTP is not available yet.");
  return {code:String(data.code),stage:data.stage||"arrival",expires:false,message:data.message||"Share this code only after your assigned Partner arrives."};
}
