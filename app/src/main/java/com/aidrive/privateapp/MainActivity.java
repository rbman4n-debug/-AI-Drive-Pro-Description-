package com.aidrive.privateapp;
import android.app.*;
import android.os.*;
import android.webkit.*;
import android.content.*;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.provider.OpenableColumns;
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
  w.setUserAgentString(w.getUserAgentString()+" AIDrivePro/0.4 (github.com/rbman4n-debug/-AI-Drive-Pro-Description-)");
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
 static final int AUDIO_PICK=51;
 MediaPlayer player;
 boolean prepared,playing;
 String song="";
 int selection;
 final AudioAttributes mediaAttrs=new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
   .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build();
 final AudioFocusRequest focus=new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
   .setAudioAttributes(mediaAttrs).setOnAudioFocusChangeListener(change->{
     if(change<0&&playing)pauseSong();
   }).build();
 void musicState(){
  if(!isDestroyed())js("window.musicState?.("+JSONObject.quote(song).replace("\u2028","\\u2028").replace("\u2029","\\u2029")+","+playing+")");
 }
 void abandon(){getSystemService(AudioManager.class).abandonAudioFocusRequest(focus);playing=false;}
 void pauseSong(){
  if(!playing)return;
  try{player.pause();}catch(IllegalStateException e){songError();return;}
  abandon();musicState();
 }
 void clearSong(){
  ++selection;
  if(playing)abandon();
  if(player!=null){player.release();player=null;}
  prepared=false;song="";
 }
 void songError(){clearSong();musicState();js("note('오디오 파일을 재생할 수 없습니다')");}
 void playSong(){
  if(!active||!prepared||playing)return;
  if(getSystemService(AudioManager.class).requestAudioFocus(focus)!=AudioManager.AUDIOFOCUS_REQUEST_GRANTED){
   js("note('다른 앱이 오디오를 사용 중입니다')");return;
  }
  playing=true;
  try{player.start();musicState();}catch(IllegalStateException e){songError();}
 }
 void openSong(android.net.Uri uri){
  clearSong();
  if(!"content".equals(uri.getScheme())){songError();return;}
  int token=selection;
  song="불러오는 중…";musicState();
  new Thread(()->{
   String name="내 오디오";
   try(android.database.Cursor c=getContentResolver().query(uri,new String[]{OpenableColumns.DISPLAY_NAME},null,null,null)){
    if(c!=null&&c.moveToFirst()&&c.getString(0)!=null)name=c.getString(0);
   }catch(Exception ignored){}
   String label=name.substring(0,Math.min(name.length(),160));
   MediaPlayer next=new MediaPlayer();
   try{
    next.setAudioAttributes(mediaAttrs);
    next.setDataSource(this,uri);
    next.prepare();
   }catch(Exception e){
    next.release();runOnUiThread(()->{if(token==selection&&!isDestroyed())songError();});return;
   }
   runOnUiThread(()->{
    if(token!=selection||isDestroyed()){next.release();return;}
    player=next;prepared=true;song=label;
    next.setOnErrorListener((p,w,e)->{if(player==p)songError();return true;});
    next.setOnCompletionListener(p->{if(player==p){abandon();musicState();}});
    musicState();playSong();
   });
  }).start();
 }
 class Bridge {
  @JavascriptInterface public void pickAudio(){runOnUiThread(()->{
   if(!active)return;
   try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("audio/*"),AUDIO_PICK);}
   catch(Exception e){js("note('파일 선택기를 열 수 없습니다')");}
  });}
  @JavascriptInterface public void toggleAudio(){runOnUiThread(()->{
   if(playing)pauseSong();else if(prepared)playSong();else if(song.isEmpty())pickAudio();
  });}
  @JavascriptInterface public void exitView(){runOnUiThread(()->moveTaskToBack(true));}
  private SharedPreferences prefs(){return getSharedPreferences("providers",MODE_PRIVATE);}
  @JavascriptInterface public boolean has(String name){return !prefs().getString(name,"").isEmpty();}
  @JavascriptInterface public void key(String name,String value){
    if(name.equals("kakao")||name.equals("oil"))prefs().edit().putString(name,value.trim()).apply();
  }
  @JavascriptInterface public void request(int id,String kind,String query){
   if(!active||query.length()>8000||!query.matches("[A-Za-z0-9%&=+._~-]+"))return;
   new Thread(()->{
    String response="null";int status=0;java.net.HttpURLConnection conn=null;
    try{
     String base;
     switch(kind){
      case "nav":base="https://apis-navi.kakaomobility.com/v1/directions";break;
      case "near":base="https://dapi.kakao.com/v2/local/search/category.json";break;
      case "find":base="https://dapi.kakao.com/v2/local/search/keyword.json";break;
      case "oil":base="https://www.opinet.co.kr/api/aroundAll.do";break;
      case "poi":base="https://overpass-api.de/api/interpreter";break;
      case "sky":base="https://api.open-meteo.com/v1/forecast";break;
      default:return;
     }
     String url=base+"?"+query+(kind.equals("oil")?"&certkey="+android.net.Uri.encode(prefs().getString("oil","")):"");
     conn=(java.net.HttpURLConnection)new java.net.URL(url).openConnection();
     conn.setInstanceFollowRedirects(false);conn.setConnectTimeout(6500);conn.setReadTimeout(14500);
     conn.setRequestProperty("User-Agent","AIDrivePro/0.4 (github.com/rbman4n-debug/-AI-Drive-Pro-Description-)");
     if(kind.equals("nav")||kind.equals("near")||kind.equals("find"))conn.setRequestProperty("Authorization","KakaoAK "+prefs().getString("kakao",""));
     status=conn.getResponseCode();
     if(status==200)try(InputStream in=conn.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
      byte[] b=new byte[16384];int n;while((n=in.read(b))!=-1){out.write(b,0,n);if(out.size()>12000000)throw new IOException();}
      response=JSONObject.quote(out.toString("UTF-8"));
     }
    }catch(Exception ignored){}finally{if(conn!=null)conn.disconnect();}
    String callback="receive("+id+","+status+","+response+")";
    runOnUiThread(()->{if(!isDestroyed())js(callback);});
   }).start();
  }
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
  if(id==AUDIO_PICK&&code==RESULT_OK&&data!=null&&data.getData()!=null)openSong(data.getData());
  if(id==4&&code==RESULT_OK&&data!=null){ArrayList<String> a=data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);if(a!=null&&!a.isEmpty())js("spoken("+JSONObject.quote(a.get(0))+")");}
 }
 protected void onResume(){super.onResume();active=true;web.onResume();js("window.wake?.()");}
 protected void onPause(){active=false;pauseSong();js("window.sleepDrive?.()");voice.stop();web.onPause();super.onPause();}
 @Override public void onBackPressed(){js("if(window.backView)backView();else Drive.exitView()");}
 protected void onDestroy(){clearSong();voice.shutdown();web.destroy();super.onDestroy();}
}
