using System;
using System.Linq;
using System.Collections.Generic;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using System.Text.RegularExpressions;
using Windows.Devices.Bluetooth;
using Windows.Devices.Bluetooth.Advertisement;
using Windows.Devices.Bluetooth.GenericAttributeProfile;
using Windows.Storage.Streams;
using System.Runtime.InteropServices.WindowsRuntime;
using Microsoft.Web.WebView2.Core;

sealed class CubeBle : IDisposable {
    readonly Form ui;
    readonly CoreWebView2 core;
    readonly JavaScriptSerializer json=new JavaScriptSerializer();
    readonly Timer timeout=new Timer{Interval=12000};
    BluetoothLEAdvertisementWatcher watcher;
    BluetoothLEDevice device;
    readonly Dictionary<string,ulong> seen=new Dictionary<string,ulong>();
    readonly Dictionary<string,GattCharacteristic> chars=new Dictionary<string,GattCharacteristic>();
    readonly List<GattDeviceService> services=new List<GattDeviceService>();
    int session,epoch;
    bool disposed;
    public class Request {public string op{get;set;} public int sid{get;set;} public string mac{get;set;} public string key{get;set;} public bool response{get;set;} public byte[] data{get;set;}}
    public CubeBle(Form win,CoreWebView2 browser){
        ui=win;core=browser;
        timeout.Tick+=(s,e)=>{StopSearch();Send("done",null);};
        core.WebMessageReceived+=(s,e)=>{
            if(e.Source!="https://cubeflow.example/"||disposed)return;
            try{string msg=e.TryGetWebMessageAsString();if(msg.Length<2000)Handle(json.Deserialize<Request>(msg));}catch(Exception){}
        };
        core.NavigationStarting+=(s,e)=>{if(!disposed)Close();};
    }
    void Post(Action a){
        try{if(!disposed)ui.BeginInvoke(new Action(()=>{if(!disposed)a();}));}catch(InvalidOperationException){}
    }
    void Send(string kind,object body){
        if(!disposed)core.PostWebMessageAsString(json.Serialize(new {sid=session,kind,body}));
    }
    void Fail(string message){Close();Send("error",new {message});}
    void StopSearch(){
        timeout.Stop();
        var w=watcher;watcher=null;
        if(w!=null)try{w.Stop();}catch(Exception){}
    }
    void Close(){
        epoch++;StopSearch();seen.Clear();chars.Clear();
        foreach(var service in services)try{service.Dispose();}catch(Exception){}
        services.Clear();
        var d=device;device=null;
        if(d!=null)try{d.Dispose();}catch(Exception){}
    }
    public void Dispose(){disposed=true;Close();timeout.Dispose();}
    // Local adapter only. The packaged smoke test never starts discovery.
    public async System.Threading.Tasks.Task<string> Check(){
        var probe=json.Deserialize<Request>("{\"op\":\"write\",\"data\":[1,128,255]}");
        if(probe.data[2]!=255||json.Serialize(probe.data)!="[1,128,255]")throw new System.IO.InvalidDataException("BLE packet serialization");
        var adapter=await BluetoothAdapter.GetDefaultAsync();
        return adapter!=null&&adapter.IsLowEnergySupported?"BLE available":"No BLE adapter";
    }
    static byte[] Bytes(IBuffer b){
        if(b==null)return new byte[0];
        using(var reader=DataReader.FromBuffer(b)){
            byte[] bytes=new byte[b.Length];reader.ReadBytes(bytes);return bytes;
        }
    }
    async void Handle(Request r){
        int token=epoch;
        try{
            if(r.op=="scan"){
                Close();token=epoch;session=r.sid;
                var a=await BluetoothAdapter.GetDefaultAsync();
                if(epoch!=token)return;
                if(a==null||!a.IsLowEnergySupported){Fail("没有可用的低功耗蓝牙，请检查电脑蓝牙适配器。");return;}
                watcher=new BluetoothLEAdvertisementWatcher{ScanningMode=BluetoothLEScanningMode.Active};
                watcher.Received+=(w,e)=>{
                    string name=e.Advertisement.LocalName;
                    if(string.IsNullOrEmpty(name)||!Regex.IsMatch(name,@"^(GAN|MG|AiCube|QY-QYSC|XMD-TornadoV4-i|MHC|WCU_MY(3|00|01|02))",RegexOptions.IgnoreCase))return;
                    ulong address=e.BluetoothAddress;
                    string hex=address.ToString("X12"),mac=string.Join(":",Enumerable.Range(0,6).Select(i=>hex.Substring(i*2,2)));
                    Post(()=>{if(watcher==w&&!seen.ContainsKey(mac)){seen[mac]=address;Send("found",new {name,mac});}});
                };
                watcher.Stopped+=(w,e)=>Post(()=>{if(watcher==w)Fail("搜索已停止，请打开 Windows 蓝牙并允许应用访问。");});
                watcher.Start();timeout.Start();return;
            }
            if(r.sid!=session)return;
            if(r.op=="end"){Close();return;}
            if(r.op=="open"){
                ulong address;
                if(!seen.TryGetValue(r.mac,out address))return;
                Close();token=epoch;
                var d=await BluetoothLEDevice.FromBluetoothAddressAsync(address);
                if(epoch!=token){if(d!=null)d.Dispose();return;}
                if(d==null){Fail("无法连接，请检查蓝牙和系统权限。");return;}
                device=d;
                d.ConnectionStatusChanged+=(source,eventArgs)=>Post(()=>{
                    if(epoch==token&&source.ConnectionStatus==BluetoothConnectionStatus.Disconnected)Fail("连接已断开，请唤醒魔方后重连。");
                });
                var list=await d.GetGattServicesAsync(BluetoothCacheMode.Uncached);
                if(epoch!=token){foreach(var svc in list.Services)svc.Dispose();return;}
                services.AddRange(list.Services);
                var items=new List<object>();
                foreach(var svc in services.ToArray()){
                    string service=svc.Uuid.ToString();
                    if(!Regex.IsMatch(service,@"^(0783b03e-7735-b5a0-1760-a305d2795cb0|6e400001-b5a3-f393-e0a9-e50e24dc4179|8653000a-43e6-47b7-9cb0-5fc21d4ae340|00000010-0000-fff7-fff6-fff5fff4fff0|0000fff0-0000-1000-8000-00805f9b34fb|00001000-0000-1000-8000-00805f9b34fb)$"))continue;
                    var result=await svc.GetCharacteristicsAsync(BluetoothCacheMode.Uncached);
                    if(epoch!=token)return;
                    foreach(var c in result.Characteristics){
                        string id=c.Uuid.ToString();
                        chars[service+"/"+id]=c;
                        var p=c.CharacteristicProperties;
                        items.Add(new {service,id,w=(p&GattCharacteristicProperties.Write)!=0,n=(p&GattCharacteristicProperties.WriteWithoutResponse)!=0});
                    }
                }
                if(items.Count==0){Fail("未读取到兼容的三阶服务，请关闭其他魔方应用后重试。");return;}
                Send("ready",new {items});return;
            }
            GattCharacteristic ch;
            if(!chars.TryGetValue(r.key,out ch))return;
            GattCommunicationStatus status;
            byte[] data=null;
            if(r.op=="notify"){
                ch.ValueChanged+=(source,e)=>{
                    byte[] value=Bytes(e.CharacteristicValue);
                    Post(()=>{if(epoch==token)Send("update",new {key=r.key,data=value});});
                };
                status=await ch.WriteClientCharacteristicConfigurationDescriptorAsync(
                    (ch.CharacteristicProperties&GattCharacteristicProperties.Notify)!=0?
                    GattClientCharacteristicConfigurationDescriptorValue.Notify:GattClientCharacteristicConfigurationDescriptorValue.Indicate);
            }else if(r.op=="read"){
                var read=await ch.ReadValueAsync(BluetoothCacheMode.Uncached);
                status=read.Status;data=Bytes(read.Value);
            }else if(r.op=="write"&&r.data!=null&&r.data.Length<=128){
                status=await ch.WriteValueAsync(r.data.AsBuffer(),r.response?GattWriteOption.WriteWithResponse:GattWriteOption.WriteWithoutResponse);
            }else return;
            if(epoch!=token)return;
            if(status==GattCommunicationStatus.Success)Send("ack",new {data});
            else Fail("魔方未响应，请重新连接。");
        }catch(Exception){if(epoch==token)Fail("无法访问蓝牙，请检查蓝牙开关、权限和其他连接。");}
    }
}


