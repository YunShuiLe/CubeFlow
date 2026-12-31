package cn.cubeflow.practice;
import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.view.*;
import android.content.*;
import android.net.Uri;
import android.webkit.*;
import android.widget.*;
import android.graphics.Color;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public final class MainActivity extends Activity {
    private static final String HOME = "https://cubeflow.example/index.html";
    private static final String ASSET = "file:///android_asset/index.html";
    private boolean usingAsset;
    private static final int PICK = 11, SAVE = 12;
    private WebView browser;
    private CubeBle ble;
    private ValueCallback<Uri[]> pending;
    private String data;
    private void notifyUser(String s){ Toast.makeText(this,s,Toast.LENGTH_SHORT).show(); }
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.WHITE);
        browser = new WebView(this);
        root.addView(browser, new FrameLayout.LayoutParams(-1,-1));
        setContentView(root);
        getWindow().setStatusBarColor(Color.WHITE);
        getWindow().setNavigationBarColor(Color.WHITE);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        if(Build.VERSION.SDK_INT>=35){
            root.setOnApplyWindowInsetsListener((view,insets)->{
                android.graphics.Insets safe=insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(safe.left,safe.top,safe.right,safe.bottom);
                return WindowInsets.CONSUMED;
            });
            root.requestApplyInsets();
        }
        WebSettings prefs=browser.getSettings();
        prefs.setJavaScriptEnabled(true);
        prefs.setDomStorageEnabled(true);
        prefs.setAllowFileAccess(false);
        prefs.setBlockNetworkLoads(true);
        prefs.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        prefs.setJavaScriptCanOpenWindowsAutomatically(false);
        prefs.setSupportMultipleWindows(false);
        if(Build.VERSION.SDK_INT>=29 && Build.VERSION.SDK_INT<33)prefs.setForceDark(WebSettings.FORCE_DARK_OFF);
        ble=new CubeBle(this,browser);
        browser.addJavascriptInterface(ble,"CubeBLE");
        browser.addJavascriptInterface(new Backup(),"CubeFlowHost");
        browser.setWebViewClient(new WebViewClient(){
            // The HTML is self-contained. Let WebView handle the data: document
            // created internally by loadDataWithBaseURL, including on reload.
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest request){
                return !ASSET.equals(request.getUrl().toString());
            }
            @Override public void onReceivedError(WebView w, WebResourceRequest request, WebResourceError error){
                if(request.isForMainFrame())retryAsset();
            }
            @Override public void onReceivedHttpError(WebView w, WebResourceRequest request, WebResourceResponse response){
                if(request.isForMainFrame())retryAsset();
            }
        });
        browser.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> cb,FileChooserParams p){
                if(pending!=null)pending.onReceiveValue(null);
                pending=cb;
                Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try{startActivityForResult(i,PICK);}catch(ActivityNotFoundException e){pending=null;cb.onReceiveValue(null);notifyUser("未找到系统文件选择器");}
                return true;
            }
        });
        loadLocalPage();
    }
    private void retryAsset(){
        if(usingAsset)return;
        usingAsset=true;
        browser.post(()->{if(!isFinishing()&&!isDestroyed())browser.loadUrl(ASSET);});
    }
    private void loadLocalPage(){
        if(usingAsset){browser.loadUrl(ASSET);return;}
        try(InputStream in=getAssets().open("index.html");ByteArrayOutputStream out=new ByteArrayOutputStream()){
            int size;byte[] chunk=new byte[32768];
            while((size=in.read(chunk))!=-1)out.write(chunk,0,size);
            browser.loadDataWithBaseURL(HOME,out.toString("UTF-8"),"text/html","UTF-8",HOME);
        }catch(IOException e){notifyUser("无法读取内置页面");}
    }
    public final class Backup {
        @JavascriptInterface public void openProject(){
            runOnUiThread(()->{
                try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://github.com/YunShuiLe/CubeFlow")));}
                catch(ActivityNotFoundException e){notifyUser("请复制项目地址，在浏览器中打开。");}
            });
        }
        @JavascriptInterface public void reloadApp(){runOnUiThread(()->{ble.stop();loadLocalPage();});}
        @JavascriptInterface public void exportData(final String json){
            runOnUiThread(()->{
                if(data!=null||json==null||json.length()>6000000)return;
                data=json;
                Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json");
                i.putExtra(Intent.EXTRA_TITLE,"CubeFlow-"+new SimpleDateFormat("yyyy-MM-dd",Locale.ROOT).format(new Date())+".json");
                try{startActivityForResult(i,SAVE);}catch(ActivityNotFoundException e){data=null;notifyUser("未找到系统文件选择器");}
            });
        }
        @JavascriptInterface public void keepAwake(final boolean value){
            runOnUiThread(()->browser.setKeepScreenOn(value));
        }
        @JavascriptInterface public void copyFormula(final String value){
            if(value==null||value.length()>350)return;
            runOnUiThread(()->((ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("CubeFlow",value)));
        }
    }
    @Override protected void onActivityResult(int request,int result,Intent i){
        super.onActivityResult(request,result,i);
        Uri dest=result==RESULT_OK&&i!=null?i.getData():null;
        if(dest!=null&&!"content".equals(dest.getScheme()))dest=null;
        if(request==PICK&&pending!=null){
            pending.onReceiveValue(dest==null?null:new Uri[]{dest});pending=null;
        }
        if(request==SAVE){
            String snapshot=data;data=null;
            if(dest==null||snapshot==null)return;
            try(OutputStream os=getContentResolver().openOutputStream(dest,"wt")){
                if(os==null)throw new IOException();
                os.write(snapshot.getBytes(StandardCharsets.UTF_8));notifyUser("备份已保存");
            }catch(Exception e){notifyUser("未能保存，请重新选择位置");}
        }
    }
    @Override public void onBackPressed(){
        browser.evaluateJavascript("!!(window.cubeBack && window.cubeBack())",s->{
            if(!"true".equals(s))moveTaskToBack(true);
        });
    }
    @Override protected void onPause(){
        browser.evaluateJavascript("if(window.cubeBackground)window.cubeBackground()",null);
        browser.setKeepScreenOn(false);browser.onPause();super.onPause();
    }
    @Override protected void onResume(){super.onResume();browser.onResume();}
    @Override public void onRequestPermissionsResult(int code,String[] p,int[] result){
        super.onRequestPermissionsResult(code,p,result);ble.permissionResult(code);
    }
    @Override protected void onDestroy(){ble.destroy();browser.removeJavascriptInterface("CubeBLE");browser.removeJavascriptInterface("CubeFlowHost");browser.destroy();super.onDestroy();}
}
