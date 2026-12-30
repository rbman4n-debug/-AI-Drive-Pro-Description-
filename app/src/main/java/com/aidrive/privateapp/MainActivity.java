package com.aidrive.privateapp;
import android.app.*;
import android.os.*;
import android.webkit.*;
import android.content.*;
import android.speech.tts.TextToSpeech;
import android.speech.RecognizerIntent;
import android.Manifest;
import androidx.webkit.WebViewAssetLoader;
import java.util.*;
import java.io.*;
import org.json.JSONObject;

public class MainActivity extends Activity {
 WebView web;
 TextToSpeech voice;
 boolean ready,active;
 static final String origin="https://appassets.androidplatform.net";
 boolean granted(String p){return checkSelfPermission(p)==0;}
 boolean local(String s){return origin.equals(s)||(origin+"/").equals(s);}
 void js(String s){web.evaluateJavascript(s,null);}
 public void onCreate(Bundle b){
  super.onCreate(b);
  getWindow().addFlags(128);
  web=new WebView(this);
  web.setOnApplyWindowInsetsListener((v,i)->{
   v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;
  });
  setContentView(web);
  voice=new TextToSpeech(this,s->{if(s==0)ready=voice.setLanguage(Locale.KOREAN)>=0;});
  WebSettings w=web.getSettings();
  w.setJavaScriptEnabled(true);w.setDomStorageEnabled(true);w.setGeolocationEnabled(true);
  w.setAllowFileAccess(false);w.setAllowContentAccess(false);w.setMediaPlaybackRequiresUserGesture(false);
  w.setUserAgentString(w.getUserAgentString()+" AIDrivePro/0.3 (github.com/rbman4n-debug/-AI-Drive-Pro-Description-)");
  WebViewAssetLoader loader=new WebViewAssetLoader.Builder().addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
  web.setWebViewClient(new WebViewClient(){
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){return loader.shouldInterceptRequest(r.getUrl());}
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
  });
  web.setWebChromeClient(new WebChromeClient(){
   public void onPermissionRequest(PermissionRequest r){
    if(active&&local(r.getOrigin().toString())&&granted(Manifest.permission.CAMERA)&&Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE))
     r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});else r.deny();
   }
   public void onGeolocationPermissionsShowPrompt(String s,GeolocationPermissions.Callback cb){
    cb.invoke(s,active&&local(s)&&(granted(Manifest.permission.ACCESS_FINE_LOCATION)||granted(Manifest.permission.ACCESS_COARSE_LOCATION)),false);
   }
  });
  web.addJavascriptInterface(new Bridge(),"Drive");
  web.loadUrl(origin+"/assets/index.html");
 }
 class Bridge {
  @JavascriptInterface public void ask(boolean cam){runOnUiThread(()->requestPermissions(cam?new String[]{Manifest.permission.CAMERA}:new String[]{Manifest.permission.ACCESS_FINE_LOCATION,Manifest.permission.ACCESS_COARSE_LOCATION},cam?1:2));}
  @JavascriptInterface public boolean allowed(boolean cam){return cam?granted(Manifest.permission.CAMERA):granted(Manifest.permission.ACCESS_FINE_LOCATION)||granted(Manifest.permission.ACCESS_COARSE_LOCATION);}
  @JavascriptInterface public void say(String text){runOnUiThread(()->{if(ready&&active)voice.speak(text,TextToSpeech.QUEUE_FLUSH,null,"nav");else js("note('한국어 음성 엔진을 확인하세요')");});}
  @JavascriptInterface public void listen(){runOnUiThread(()->{
   try{startActivityForResult(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE,"ko-KR"),4);}
   catch(Exception e){js("note('음성 검색 앱 없음')");}
  });}
  @JavascriptInterface public void external(double lat,double lon){runOnUiThread(()->{
   try{startActivity(new Intent(Intent.ACTION_VIEW,android.net.Uri.parse("geo:0,0?q="+lat+","+lon)));}
   catch(Exception e){js("note('호환 지도 앱 없음')");}
  });}
  @JavascriptInterface public boolean save(String data){
   if(Build.VERSION.SDK_INT<29||data.length()>60000000)return false;
   ContentValues cv=new ContentValues();cv.put("_display_name","Drive-"+System.currentTimeMillis()+".webm");cv.put("mime_type","video/webm");cv.put("is_pending",1);
   ContentResolver cr=getContentResolver();android.net.Uri uri=null;
   try{
    uri=cr.insert(android.provider.MediaStore.Video.Media.EXTERNAL_CONTENT_URI,cv);
    try(OutputStream o=cr.openOutputStream(uri)){o.write(android.util.Base64.decode(data,0));}
    cv.clear();cv.put("is_pending",0);cr.update(uri,cv,null,null);return true;
   }catch(Exception e){if(uri!=null)cr.delete(uri,null,null);return false;}
  }
 }
 public void onRequestPermissionsResult(int id,String[] p,int[] g){super.onRequestPermissionsResult(id,p,g);js("setTimeout(()=>permit("+id+"),350)");}
 protected void onActivityResult(int id,int code,Intent data){
  super.onActivityResult(id,code,data);
  if(id==4&&code==RESULT_OK&&data!=null){ArrayList<String> a=data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);if(a!=null&&!a.isEmpty())js("spoken("+JSONObject.quote(a.get(0))+")");}
 }
 protected void onResume(){super.onResume();active=true;web.onResume();js("window.wake?.()");}
 protected void onPause(){active=false;js("window.sleepDrive?.()");voice.stop();web.onPause();super.onPause();}
 protected void onDestroy(){voice.shutdown();web.destroy();super.onDestroy();}
}
