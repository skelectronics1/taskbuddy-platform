export function createOtpRequestId(prefix="CUST") {
  const token=globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
  return "TB-"+prefix+"-"+token;
}

export function createPhoneOtpClient(supabase) {
  if(!supabase?.functions?.invoke)throw new Error("Supabase Functions client is required for OTP.");
  return async function taskBuddyPhoneOtp(action,phone,requestId,extra={}) {
    const {data,error}=await supabase.functions.invoke("taskbuddy-phone-otp",{
      body:{action,phone,app:"customer",request_id:requestId,...extra}
    });
    if(error){
      let message=error.message||"OTP service is temporarily unavailable.";
      try{const payload=await error.context?.json();if(payload?.error)message=payload.error;}catch{}
      throw new Error(message);
    }
    if(!data?.success){
      const failure=new Error(data?.error||"OTP request could not be completed.");
      failure.code=data?.code||"";
      failure.attempts_remaining=data?.attempts_remaining;
      throw failure;
    }
    return data;
  };
}
