package com.taskbuddy.partner;
import android.Manifest;
import android.content.Intent;
import android.provider.Settings;
import android.os.Build;
import android.net.Uri;
import android.content.pm.PackageManager;
import androidx.core.content.ContextCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
@CapacitorPlugin(name="TaskBuddyNavigation")
public class TaskBuddyNavigationPlugin extends Plugin {
 @PluginMethod public void startNavigation(PluginCall call) {
  Double lat=call.getDouble("latitude"),lng=call.getDouble("longitude");
  String title=call.getString("title","TaskBuddy assigned location");
  String mode=call.getString("travelMode","DRIVING");
  if(lat==null||lng==null||lat < -90||lat > 90||lng < -180||lng > 180){call.reject("A verified booking destination is required.");return;}
  if(!"DRIVING".equals(mode)&&!"TWO_WHEELER".equals(mode)){call.reject("Unsupported route mode.");return;}
  if(ContextCompat.checkSelfPermission(getContext(),Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED){call.reject("Precise location permission is required.");return;}
  Intent intent=new Intent(getContext(),TaskBuddyNavigationActivity.class);
  intent.putExtra(TaskBuddyNavigationActivity.EXTRA_LATITUDE,lat);
  intent.putExtra(TaskBuddyNavigationActivity.EXTRA_LONGITUDE,lng);
  intent.putExtra(TaskBuddyNavigationActivity.EXTRA_TITLE,title);
  intent.putExtra(TaskBuddyNavigationActivity.EXTRA_MODE,mode);
  getActivity().runOnUiThread(()->{try{getActivity().startActivity(intent);call.resolve();}catch(Exception error){call.reject("TaskBuddy in-app navigation could not be opened.",error);}});
 }
 @PluginMethod public void openGoogleMapsDirections(PluginCall call) {
  Double lat=call.getDouble("latitude"),lng=call.getDouble("longitude");
  if(lat==null||lng==null||lat < -90||lat > 90||lng < -180||lng > 180){call.reject("A verified booking destination is required for Google Maps backup.");return;}
  if(Build.VERSION.SDK_INT>=23&&!Settings.canDrawOverlays(getContext())){
   Intent permission=new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,Uri.parse("package:"+getContext().getPackageName()));
   permission.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
   getActivity().startActivity(permission);
   call.reject("Enable TaskBuddy's Display over other apps permission, return to TaskBuddy, then tap Google Maps backup again.");
   return;
  }
  Intent overlay=new Intent(getContext(),TaskBuddyOverlayService.class);overlay.setAction(TaskBuddyOverlayService.ACTION_SHOW);
  try{if(Build.VERSION.SDK_INT>=26)ContextCompat.startForegroundService(getContext(),overlay);else getContext().startService(overlay);}
  catch(Exception error){call.reject("TaskBuddy floating overlay could not start. Google Maps backup was not opened.",error);return;}
  Uri navigationUri=Uri.parse("google.navigation:q="+lat+","+lng+"&mode=d");
  Intent intent=new Intent(Intent.ACTION_VIEW,navigationUri);intent.setPackage("com.google.android.apps.maps");
  try{
   if(intent.resolveActivity(getContext().getPackageManager())==null){Uri webUri=Uri.parse("https://www.google.com/maps/dir/?api=1&destination="+lat+","+lng+"&travelmode=driving");intent=new Intent(Intent.ACTION_VIEW,webUri);}
   intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);getContext().startActivity(intent);call.resolve();
  }catch(Exception error){call.reject("Google Maps could not be opened. Install Google Maps or use its web directions link.",error);}
 }
 @PluginMethod public void startLocationTracking(PluginCall call) {
  String id=call.getString("bookingId"),access=call.getString("accessToken"),refresh=call.getString("refreshToken");
  String url=call.getString("supabaseUrl"),key=call.getString("publishableKey");
  if(id==null||!id.matches("(?i)^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$")||access==null||access.isEmpty()||refresh==null||refresh.isEmpty()||url==null||!url.startsWith("https://")||key==null||key.isEmpty()){
   call.reject("Secure Partner GPS session details are incomplete.");return;
  }
  if(ContextCompat.checkSelfPermission(getContext(),Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED){
   call.reject("Precise location permission is required for live booking tracking.");return;
  }
  Intent intent=new Intent(getContext(),PartnerLocationService.class);
  intent.setAction(PartnerLocationService.ACTION_START);
  intent.putExtra(PartnerLocationService.EXTRA_BOOKING_ID,id);
  intent.putExtra(PartnerLocationService.EXTRA_ACCESS_TOKEN,access);
  intent.putExtra(PartnerLocationService.EXTRA_REFRESH_TOKEN,refresh);
  intent.putExtra(PartnerLocationService.EXTRA_SUPABASE_URL,url);
  intent.putExtra(PartnerLocationService.EXTRA_PUBLISHABLE_KEY,key);
  try{ContextCompat.startForegroundService(getContext(),intent);call.resolve();}
  catch(Exception error){call.reject("Android could not start foreground GPS sharing.",error);}
 }
 @PluginMethod public void stopLocationTracking(PluginCall call) {
  String id=call.getString("bookingId");
  if(id==null||id.trim().isEmpty()){call.reject("Booking ID is required.");return;}
  Intent intent=new Intent(getContext(),PartnerLocationService.class);
  intent.setAction(PartnerLocationService.ACTION_STOP);intent.putExtra(PartnerLocationService.EXTRA_BOOKING_ID,id);
  try{getContext().startService(intent);call.resolve();}
  catch(Exception error){call.reject("Could not stop live GPS sharing.",error);}
 }
}