package com.taskbuddy.partner;
import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.view.View;
import android.view.Gravity;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.core.app.ActivityCompat;
import androidx.fragment.app.FragmentActivity;
import com.google.android.libraries.navigation.AudioGuidanceSettings;
import com.google.android.libraries.navigation.ListenableResultFuture;
import com.google.android.libraries.navigation.NavigationApi;
import com.google.android.libraries.navigation.SupportNavigationFragment;
import com.google.android.libraries.navigation.Navigator;
import com.google.android.libraries.navigation.RoutingOptions;
import com.google.android.libraries.navigation.Waypoint;
public class TaskBuddyNavigationActivity extends FragmentActivity {
 public static final String EXTRA_LATITUDE="taskbuddy_nav_latitude",EXTRA_LONGITUDE="taskbuddy_nav_longitude",EXTRA_TITLE="taskbuddy_nav_title",EXTRA_MODE="taskbuddy_nav_mode";
 private static final int LOCATION_REQUEST=7301;
 private Navigator navigator;private SupportNavigationFragment fragment;private double lat,lng;private String title,mode;
 @Override protected void onCreate(Bundle state){
  super.onCreate(state);lat=getIntent().getDoubleExtra(EXTRA_LATITUDE,Double.NaN);lng=getIntent().getDoubleExtra(EXTRA_LONGITUDE,Double.NaN);title=getIntent().getStringExtra(EXTRA_TITLE);mode=getIntent().getStringExtra(EXTRA_MODE);
  if(!Double.isFinite(lat)||lat < -90||lat > 90||!Double.isFinite(lng)||lng < -180||lng > 180){finish();return;}
  FrameLayout root=new FrameLayout(this);int id=View.generateViewId();root.setId(id);
  if("TWO_WHEELER".equals(mode)){
   TextView caution=new TextView(this);caution.setText("Two-wheeler route guidance is beta and may miss local restrictions. Follow road signs and use your judgement.");caution.setTextColor(0xFFFFFFFF);caution.setTextSize(12);caution.setPadding(18,12,18,12);caution.setBackgroundColor(0xDD102B46);
   FrameLayout.LayoutParams warningParams=new FrameLayout.LayoutParams(-1,-2,Gravity.BOTTOM);warningParams.setMargins(12,0,12,18);root.addView(caution,warningParams);
  }
  setContentView(root);
  fragment=new SupportNavigationFragment();getSupportFragmentManager().beginTransaction().replace(id,fragment).commitNow();
  if(ActivityCompat.checkSelfPermission(this,Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED){ActivityCompat.requestPermissions(this,new String[]{Manifest.permission.ACCESS_FINE_LOCATION},LOCATION_REQUEST);return;}
  initializeNavigation();
 }
 private void initializeNavigation(){
  NavigationApi.getNavigator(this,new NavigationApi.NavigatorListener(){
   @Override public void onNavigatorReady(@NonNull Navigator ready){
    navigator=ready;
    fragment.getMapAsync(map->{map.setBuildingsEnabled(true);map.setTrafficEnabled(true);map.followMyLocation(com.google.android.gms.maps.GoogleMap.CameraPerspective.TILTED);});
    RoutingOptions options=new RoutingOptions();options.travelMode("TWO_WHEELER".equals(mode)?RoutingOptions.TravelMode.TWO_WHEELER:RoutingOptions.TravelMode.DRIVING);
    Waypoint destination=Waypoint.builder().setLatLng(lat,lng).setTitle(title==null?"TaskBuddy destination":title).build();
    ListenableResultFuture<Navigator.RouteStatus> route=navigator.setDestination(destination,options);
    route.setOnResultListener(status->{
     if(status==Navigator.RouteStatus.OK){
      navigator.setAudioGuidanceSettings(AudioGuidanceSettings.builder().setGuidanceMode(AudioGuidanceSettings.GuidanceMode.VOICE_ALERTS_AND_GUIDANCE).build());
      navigator.startGuidance();
     }else{Toast.makeText(thisActivity(), "Google could not calculate this route ("+status+"). Navigation was not started.",Toast.LENGTH_LONG).show();finish();}
    });
   }
   @Override public void onError(@NavigationApi.ErrorCode int code){
    String message=code==NavigationApi.ErrorCode.NOT_AUTHORIZED?"Google Navigation API is not enabled or this key is not authorized.":code==NavigationApi.ErrorCode.TERMS_NOT_ACCEPTED?"Google Navigation terms must be accepted.":code==NavigationApi.ErrorCode.NETWORK_ERROR?"Network unavailable while starting Google Navigation.":"Navigation initialization failed ("+code+").";
    Toast.makeText(TaskBuddyNavigationActivity.this,message,Toast.LENGTH_LONG).show();finish();
   }
  });
 }
 private TaskBuddyNavigationActivity thisActivity(){return this;}
 @Override public void onRequestPermissionsResult(int request,@NonNull String[] permissions,@NonNull int[] grants){super.onRequestPermissionsResult(request,permissions,grants);if(request==LOCATION_REQUEST){if(grants.length>0&&grants[0]==PackageManager.PERMISSION_GRANTED)initializeNavigation();else{Toast.makeText(this,"Precise location is required for turn-by-turn navigation.",Toast.LENGTH_LONG).show();finish();}}}
 @Override protected void onDestroy(){if(isFinishing()&&navigator!=null){try{navigator.stopGuidance();}catch(Exception ignored){}}super.onDestroy();}
}