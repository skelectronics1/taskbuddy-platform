package com.taskbuddy.partner;
import android.Manifest;
import android.content.Intent;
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
  getActivity().runOnUiThread(()->getActivity().startActivity(intent));
  call.resolve();
 }
}