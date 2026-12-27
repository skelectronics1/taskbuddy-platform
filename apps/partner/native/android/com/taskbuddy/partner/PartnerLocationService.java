package com.taskbuddy.partner;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.os.Build;
import android.os.IBinder;
import android.os.Looper;
import android.util.Log;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;
import com.google.android.gms.location.FusedLocationProviderClient;
import com.google.android.gms.location.LocationCallback;
import com.google.android.gms.location.LocationRequest;
import com.google.android.gms.location.LocationResult;
import com.google.android.gms.location.LocationServices;
import com.google.android.gms.location.Priority;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.TimeZone;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class PartnerLocationService extends Service {
 public static final String ACTION_START="com.taskbuddy.partner.location.START",ACTION_STOP="com.taskbuddy.partner.location.STOP";
 public static final String EXTRA_BOOKING_ID="booking_id",EXTRA_ACCESS_TOKEN="access_token",EXTRA_REFRESH_TOKEN="refresh_token",EXTRA_SUPABASE_URL="supabase_url",EXTRA_PUBLISHABLE_KEY="publishable_key";
 private static final String TAG="TaskBuddyPartnerGPS",CHANNEL="taskbuddy_partner_live_location";private static final int NOTIFICATION_ID=7302;
 private static final class Session {String access,refresh,url,key;long tokenUpdatedAt;Session(String a,String r,String u,String k){access=a;refresh=r;url=u;key=k;tokenUpdatedAt=System.currentTimeMillis();}}
 private final Map<String,Session> sessions=Collections.synchronizedMap(new HashMap<>());
 private final ExecutorService network=Executors.newSingleThreadExecutor();
 private FusedLocationProviderClient fused;private LocationCallback callback;private long lastFixAt;
 @Override public int onStartCommand(Intent intent,int flags,int startId){
  if(intent==null){stopSelf();return START_NOT_STICKY;}
  String id=intent.getStringExtra(EXTRA_BOOKING_ID);
  if(ACTION_STOP.equals(intent.getAction())){if(id!=null)sessions.remove(id);if(sessions.isEmpty())stopSelf();return START_NOT_STICKY;}
  if(!ACTION_START.equals(intent.getAction())||id==null||id.trim().isEmpty()){stopSelf();return START_NOT_STICKY;}
  String access=intent.getStringExtra(EXTRA_ACCESS_TOKEN),refresh=intent.getStringExtra(EXTRA_REFRESH_TOKEN),url=intent.getStringExtra(EXTRA_SUPABASE_URL),key=intent.getStringExtra(EXTRA_PUBLISHABLE_KEY);
  if(access==null||refresh==null||url==null||key==null){stopSelf();return START_NOT_STICKY;}
  sessions.put(id,new Session(access,refresh,url,key));startForegroundNotification();startLocationUpdates();return START_NOT_STICKY;
 }
 private void startForegroundNotification(){
  NotificationManager manager=getSystemService(NotificationManager.class);
  if(Build.VERSION.SDK_INT>=Build.VERSION_CODES.O){NotificationChannel channel=new NotificationChannel(CHANNEL,"TaskBuddy active booking location",NotificationManager.IMPORTANCE_LOW);channel.setDescription("Shares Partner GPS during accepted active bookings.");manager.createNotificationChannel(channel);}
  Notification.Builder builder=Build.VERSION.SDK_INT>=Build.VERSION_CODES.O?new Notification.Builder(this,CHANNEL):new Notification.Builder(this);
  Notification notification=builder.setSmallIcon(android.R.drawable.ic_menu_mylocation).setContentTitle("TaskBuddy live location is active").setContentText("Sharing GPS for your active booking.").setOngoing(true).build();
  if(Build.VERSION.SDK_INT>=29)startForeground(NOTIFICATION_ID,notification,ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);else startForeground(NOTIFICATION_ID,notification);
 }
 private void startLocationUpdates(){
  if(ContextCompat.checkSelfPermission(this,Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED){stopSelf();return;}
  if(fused==null)fused=LocationServices.getFusedLocationProviderClient(this);if(callback!=null)return;
  callback=new LocationCallback(){@Override public void onLocationResult(LocationResult result){
   if(result==null||result.getLastLocation()==null)return;Location location=result.getLastLocation();
   long now=System.currentTimeMillis();if(now-lastFixAt<4500)return;if(location.hasAccuracy()&&location.getAccuracy()>100f)return;lastFixAt=now;
   Map<String,Session> copy;synchronized(sessions){copy=new HashMap<>(sessions);}
   for(Map.Entry<String,Session> entry:copy.entrySet())network.execute(()->publish(entry.getKey(),entry.getValue(),location));
  }};
  LocationRequest request=new LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY,5000).setMinUpdateIntervalMillis(3000).setMinUpdateDistanceMeters(5f).build();
  try{fused.requestLocationUpdates(request,callback,Looper.getMainLooper());}catch(SecurityException error){Log.e(TAG,"GPS permission lost.",error);stopSelf();}
 }
 private void publish(String booking,Session session,Location location){
  try{
   if(System.currentTimeMillis()-session.tokenUpdatedAt>35L*60L*1000L&&!refresh(session)){sessions.remove(booking);stopIfEmpty();return;}
   JSONObject body=new JSONObject();body.put("p_booking_id",booking);body.put("p_latitude",location.getLatitude());body.put("p_longitude",location.getLongitude());
   body.put("p_accuracy_m",location.hasAccuracy()?location.getAccuracy():JSONObject.NULL);body.put("p_heading_degrees",location.hasBearing()?location.getBearing():JSONObject.NULL);body.put("p_speed_mps",location.hasSpeed()?location.getSpeed():JSONObject.NULL);
   SimpleDateFormat format=new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",Locale.US);format.setTimeZone(TimeZone.getTimeZone("UTC"));body.put("p_captured_at",format.format(new Date(location.getTime())));
   int status=post(session.url+"/rest/v1/rpc/taskbuddy_publish_booking_location",body,session,session.access);
   if(status==401&&refresh(session))status=post(session.url+"/rest/v1/rpc/taskbuddy_publish_booking_location",body,session,session.access);
   if(status==401||status==403||status==404){sessions.remove(booking);stopIfEmpty();}else if(status<200||status>=300)Log.w(TAG,"GPS publish returned HTTP "+status);
  }catch(Exception error){Log.w(TAG,"GPS publish failed.",error);}
 }
 private synchronized boolean refresh(Session session){
  try{JSONObject body=new JSONObject();body.put("refresh_token",session.refresh);int status=post(session.url+"/auth/v1/token?grant_type=refresh_token",body,session,null);
   JSONObject response=lastResponse;if(status<200||status>=300||response==null||response.optString("access_token").isEmpty())return false;
   session.access=response.getString("access_token");if(!response.optString("refresh_token").isEmpty())session.refresh=response.getString("refresh_token");session.tokenUpdatedAt=System.currentTimeMillis();return true;
  }catch(Exception error){Log.w(TAG,"Session refresh failed.",error);return false;}
 }
 private volatile JSONObject lastResponse;
 private int post(String endpoint,JSONObject body,Session session,String bearer)throws Exception{
  HttpURLConnection connection=(HttpURLConnection)new URL(endpoint).openConnection();connection.setRequestMethod("POST");connection.setConnectTimeout(8000);connection.setReadTimeout(8000);connection.setDoOutput(true);
  connection.setRequestProperty("Content-Type","application/json");connection.setRequestProperty("apikey",session.key);if(bearer!=null)connection.setRequestProperty("Authorization","Bearer "+bearer);
  byte[] bytes=body.toString().getBytes(StandardCharsets.UTF_8);connection.setFixedLengthStreamingMode(bytes.length);try(OutputStream out=connection.getOutputStream()){out.write(bytes);}
  int status=connection.getResponseCode();InputStream input=status>=400?connection.getErrorStream():connection.getInputStream();lastResponse=null;
  if(input!=null){ByteArrayOutputStream output=new ByteArrayOutputStream();byte[] buffer=new byte[2048];int count;while((count=input.read(buffer))!=-1)output.write(buffer,0,count);input.close();byte[] response=output.toByteArray();if(status>=200&&status<300&&response.length>0){try{lastResponse=new JSONObject(new String(response,StandardCharsets.UTF_8));}catch(Exception ignored){}}}
  connection.disconnect();return status;
 }
 private void stopIfEmpty(){if(sessions.isEmpty())stopSelf();}
 @Override public void onDestroy(){if(fused!=null&&callback!=null)fused.removeLocationUpdates(callback);network.shutdown();super.onDestroy();}
 @Nullable @Override public IBinder onBind(Intent intent){return null;}
}