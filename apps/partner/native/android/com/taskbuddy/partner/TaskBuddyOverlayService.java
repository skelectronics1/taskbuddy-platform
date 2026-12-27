package com.taskbuddy.partner;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.os.Build;
import android.os.IBinder;
import android.view.Gravity;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.annotation.Nullable;

public class TaskBuddyOverlayService extends Service {
 public static final String ACTION_SHOW="com.taskbuddy.partner.overlay.SHOW",ACTION_HIDE="com.taskbuddy.partner.overlay.HIDE";
 private static final String CHANNEL="taskbuddy_navigation_overlay",TAG="TaskBuddyOverlay";
 private WindowManager windowManager;private LinearLayout panel;private boolean attached;
 @Override public int onStartCommand(Intent intent,int flags,int startId){
  if(intent==null||ACTION_HIDE.equals(intent.getAction())){removeOverlay();stopForeground(true);stopSelf();return START_NOT_STICKY;}
  if(!ACTION_SHOW.equals(intent.getAction())){stopSelf();return START_NOT_STICKY;}
  showNotification();showOverlay();return START_STICKY;
 }
 private void showNotification(){
  NotificationManager manager=getSystemService(NotificationManager.class);
  if(Build.VERSION.SDK_INT>=Build.VERSION_CODES.O)manager.createNotificationChannel(new NotificationChannel(CHANNEL,"TaskBuddy floating navigation",NotificationManager.IMPORTANCE_LOW));
  Notification.Builder builder=Build.VERSION.SDK_INT>=Build.VERSION_CODES.O?new Notification.Builder(this,CHANNEL):new Notification.Builder(this);
  Notification notification=builder.setSmallIcon(android.R.drawable.ic_dialog_map).setContentTitle("TaskBuddy overlay active").setContentText("Floating shortcut is visible over Google Maps.").setOngoing(true).build();
  if(Build.VERSION.SDK_INT>=34)startForeground(7303,notification,android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
  else startForeground(7303,notification);
 }
 private void showOverlay(){
  if(attached)return;windowManager=(WindowManager)getSystemService(WINDOW_SERVICE);
  panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);panel.setPadding(dp(14),dp(11),dp(14),dp(11));panel.setBackgroundColor(0xEE102B46);panel.setElevation(dp(10));
  TextView title=new TextView(this);title.setText("TaskBuddy · Backup navigation");title.setTextColor(0xFFFFFFFF);title.setTextSize(14);title.setTypeface(Typeface.DEFAULT,Typeface.BOLD);
  TextView detail=new TextView(this);detail.setText("Google Maps is guiding you. Booking and OTP stay in TaskBuddy.");detail.setTextColor(0xFFE2EDF7);detail.setTextSize(11);detail.setPadding(0,dp(4),0,dp(7));
  Button back=new Button(this);back.setText("Back to TaskBuddy");back.setOnClickListener(v->{Intent launch=getPackageManager().getLaunchIntentForPackage(getPackageName());if(launch!=null){launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);startActivity(launch);}removeOverlay();stopForeground(true);stopSelf();});
  Button close=new Button(this);close.setText("Hide floating card");close.setOnClickListener(v->{removeOverlay();stopForeground(true);stopSelf();});
  panel.addView(title);panel.addView(detail);panel.addView(back);panel.addView(close);
  int type=Build.VERSION.SDK_INT>=26?WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY:WindowManager.LayoutParams.TYPE_PHONE;
  WindowManager.LayoutParams params=new WindowManager.LayoutParams(dp(292),WindowManager.LayoutParams.WRAP_CONTENT,type,WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE|WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,PixelFormat.TRANSLUCENT);
  params.gravity=Gravity.TOP|Gravity.END;params.x=dp(10);params.y=dp(70);
  try{windowManager.addView(panel,params);attached=true;}catch(Exception error){stopForeground(true);stopSelf();}
 }
 private int dp(int value){return (int)(value*getResources().getDisplayMetrics().density+0.5f);}
 private void removeOverlay(){if(attached&&windowManager!=null&&panel!=null){try{windowManager.removeView(panel);}catch(Exception ignored){}attached=false;panel=null;}}
 @Override public void onDestroy(){removeOverlay();super.onDestroy();}
 @Nullable @Override public IBinder onBind(Intent intent){return null;}
}
