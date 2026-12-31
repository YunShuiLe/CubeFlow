package cn.cubeflow.practice;

import android.Manifest;
import android.app.Activity;
import android.bluetooth.*;
import android.bluetooth.le.*;
import android.content.pm.PackageManager;
import android.os.*;
import android.webkit.*;
import java.util.*;
import org.json.*;

// All connection state is owned by the UI thread. Only the chosen cube is accessible.
public final class CubeBle {
    private static final int ASK=33;
    private static final UUID CCC=UUID.fromString("00002902-0000-1000-8000-00805f9b34fb");
    private final Activity host;
    private final WebView web;
    private final Handler ui=new Handler(Looper.getMainLooper());
    private final Map<String,BluetoothDevice> devices=new HashMap<>();
    private final Map<String,BluetoothGattCharacteristic> chars=new HashMap<>();
    private BluetoothLeScanner scanner;
    private ScanCallback scan;
    private BluetoothGatt link;
    private int sid,permissionSession;
    private boolean discovering,closed;
    private final Runnable endScan=()->{stopScan();send("done");};

    CubeBle(Activity host,WebView web){this.host=host;this.web=web;}
    private void send(String kind,Object... fields){
        if(closed)return;
        try{
            JSONObject j=new JSONObject().put("sid",sid).put("kind",kind);
            for(int i=0;i<fields.length;i+=2)j.put((String)fields[i],fields[i+1]);
            web.evaluateJavascript("window.cubeBleEvent&&window.cubeBleEvent("+JSONObject.quote(j.toString())+")",null);
        }catch(Exception ignored){}
    }
    private void stopScan(){
        ui.removeCallbacks(endScan);
        try{if(scan!=null&&scanner!=null)scanner.stopScan(scan);}catch(Exception ignored){}
        scan=null;scanner=null;
    }
    void stop(){
        stopScan();devices.clear();chars.clear();discovering=false;
        BluetoothGatt old=link;link=null;
        if(old!=null){try{old.disconnect();}catch(Exception ignored){}try{old.close();}catch(Exception ignored){}}
    }
    void destroy(){closed=true;stop();ui.removeCallbacksAndMessages(null);}
    private void fail(String m){stop();send("error","message",m);}
    private String[] permissions(){
        return Build.VERSION.SDK_INT>=31 ? new String[]{Manifest.permission.BLUETOOTH_SCAN,Manifest.permission.BLUETOOTH_CONNECT}
            : new String[]{Manifest.permission.ACCESS_FINE_LOCATION};
    }
    void permissionResult(int request){
        if(request!=ASK||permissionSession!=sid||closed)return;
        for(String p:permissions())if(host.checkSelfPermission(p)!=PackageManager.PERMISSION_GRANTED){
            fail(Build.VERSION.SDK_INT>=31?"请在应用权限中允许「附近的设备」后重试。":"搜索需要定位权限，请允许并打开系统定位。");return;
        }
        begin();
    }
    private void begin(){
        try{
            BluetoothManager mgr=host.getSystemService(BluetoothManager.class);
            BluetoothAdapter adapter=mgr==null?null:mgr.getAdapter();
            if(adapter==null||!host.getPackageManager().hasSystemFeature("android.hardware.bluetooth_le")){
                fail("此设备没有可用的低功耗蓝牙。");return;
            }
            for(String p:permissions())if(host.checkSelfPermission(p)!=PackageManager.PERMISSION_GRANTED){
                permissionSession=sid;host.requestPermissions(permissions(),ASK);return;
            }
            if(!adapter.isEnabled()){fail("请打开系统蓝牙后重新搜索。");return;}
            scanner=adapter.getBluetoothLeScanner();
            if(scanner==null){fail("蓝牙暂不可用，请重新打开蓝牙。");return;}
            scan=new ScanCallback(){
                @Override public void onScanResult(int type,ScanResult r){
                    if(scan!=this||r.getScanRecord()==null)return;
                    String name=r.getScanRecord().getDeviceName();
                    if(name==null||!name.matches("(?i)^(GAN|MG|AiCube|QY-QYSC|XMD-TornadoV4-i|MHC|WCU_MY(3|00|01|02)).*"))return;
                    String mac=r.getDevice().getAddress();
                    if(devices.containsKey(mac))return;
                    devices.put(mac,r.getDevice());send("found","name",name,"mac",mac);
                }
                @Override public void onScanFailed(int code){
                    if(scan==this)fail("搜索失败，请等待半分钟再试（"+code+"）。");
                }
            };
            scanner.startScan(null,new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(),scan);
            ui.postDelayed(endScan,12000);
        }catch(Exception e){fail("无法使用蓝牙，请检查系统权限和蓝牙开关。");}
    }
    private void discover(BluetoothGatt g){
        if(g!=link||discovering)return;
        discovering=true;
        try{if(!g.discoverServices())fail("无法读取魔方服务。");}catch(Exception e){fail("蓝牙服务不可用。");}
    }
    private static JSONArray bytes(byte[] a){
        JSONArray j=new JSONArray();
        if(a!=null)for(byte b:a)j.put(b&255);
        return j;
    }
    private void ack(BluetoothGatt g,int status,byte[] data){
        final JSONArray result=bytes(data);
        ui.post(()->{if(g==link){if(status==0)send("ack","data",result);else fail("魔方通信失败（"+status+"），请重连。");}});
    }
    private final BluetoothGattCallback cb=new BluetoothGattCallback(){
        @Override public void onConnectionStateChange(BluetoothGatt g,int status,int state){
            ui.post(()->{
                if(g!=link)return;
                if(status!=0||state==BluetoothProfile.STATE_DISCONNECTED){fail("魔方连接中断，请唤醒后重连。");return;}
                if(state==BluetoothProfile.STATE_CONNECTED){
                    try{if(g.requestMtu(128)){ui.postDelayed(()->discover(g),1600);return;}}catch(Exception ignored){}
                    discover(g);
                }
            });
        }
        @Override public void onMtuChanged(BluetoothGatt g,int mtu,int status){ui.post(()->discover(g));}
        @Override public void onServicesDiscovered(BluetoothGatt g,int status){
            ui.post(()->{
                if(g!=link)return;
                try{
                    if(status!=0)throw new Exception();
                    JSONArray list=new JSONArray();
                    for(BluetoothGattService s:g.getServices()){
                        String service=s.getUuid().toString();
                        if(!service.matches("0783b03e-7735-b5a0-1760-a305d2795cb0|6e400001-b5a3-f393-e0a9-e50e24dc4179|8653000a-43e6-47b7-9cb0-5fc21d4ae340|00000010-0000-fff7-fff6-fff5fff4fff0|0000fff0-0000-1000-8000-00805f9b34fb|00001000-0000-1000-8000-00805f9b34fb"))continue;
                        for(BluetoothGattCharacteristic c:s.getCharacteristics()){
                            String id=c.getUuid().toString(),key=service+"/"+id;
                            chars.put(key,c);
                            list.put(new JSONObject().put("service",service).put("id",id).put("w",(c.getProperties()&8)!=0).put("n",(c.getProperties()&4)!=0));
                        }
                    }
                    if(list.length()==0){fail("未找到兼容的 GAN、奇艺或魔域文化三阶服务。");return;}
                    send("ready","items",list);
                }catch(Exception e){fail("读取魔方服务失败，请重连。");}
            });
        }
        @Override public void onCharacteristicChanged(BluetoothGatt g,BluetoothGattCharacteristic c){
            JSONArray value=bytes(c.getValue());
            String key=c.getService().getUuid()+"/"+c.getUuid();
            ui.post(()->{if(g==link)send("update","key",key,"data",value);});
        }
        @Override public void onCharacteristicRead(BluetoothGatt g,BluetoothGattCharacteristic c,int status){ack(g,status,c.getValue());}
        @Override public void onCharacteristicWrite(BluetoothGatt g,BluetoothGattCharacteristic c,int status){ack(g,status,null);}
        @Override public void onDescriptorWrite(BluetoothGatt g,BluetoothGattDescriptor d,int status){ack(g,status,null);}
    };
    @JavascriptInterface public void post(String text){
        if(text==null||text.length()>2000)return;
        ui.post(()->{
            if(closed)return;
            try{
                JSONObject j=new JSONObject(text);
                int id=j.getInt("sid");String op=j.getString("op");
                if("scan".equals(op)){stop();sid=id;begin();return;}
                if(sid!=id)return;
                if("end".equals(op)){stop();sid=0;return;}
                if("open".equals(op)){
                    BluetoothDevice d=devices.get(j.getString("mac"));stop();
                    if(d==null)throw new Exception();
                    link=d.connectGatt(host,false,cb,BluetoothDevice.TRANSPORT_LE);
                    if(link==null)throw new Exception();
                    return;
                }
                BluetoothGattCharacteristic c=chars.get(j.getString("key"));
                if(link==null||c==null)return;
                boolean ok=false;
                if("notify".equals(op)){
                    BluetoothGattDescriptor d=c.getDescriptor(CCC);
                    boolean indicate=(c.getProperties()&16)==0;
                    ok=link.setCharacteristicNotification(c,true)&&d!=null&&
                        d.setValue(indicate?BluetoothGattDescriptor.ENABLE_INDICATION_VALUE:BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE)&&link.writeDescriptor(d);
                }else if("read".equals(op))ok=link.readCharacteristic(c);
                else if("write".equals(op)){
                    JSONArray a=j.getJSONArray("data");
                    if(a.length()>128)throw new Exception();
                    byte[] v=new byte[a.length()];
                    for(int i=0;i<v.length;i++)v[i]=(byte)a.getInt(i);
                    c.setWriteType(j.optBoolean("response")?BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT:BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE);
                    ok=c.setValue(v)&&link.writeCharacteristic(c);
                }
                if(!ok)throw new Exception();
            }catch(Exception e){fail("魔方操作未成功，请检查权限，断开其他应用后重试。");}
        });
    }
}

