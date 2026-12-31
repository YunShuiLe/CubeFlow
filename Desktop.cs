using System;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
using System.Reflection;
using System.Threading.Tasks;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
[assembly: AssemblyTitle("CubeFlow")]
[assembly: AssemblyDescription("CubeFlow · 魔方公式库")]
[assembly: AssemblyVersion("1.5.1.0")]
static class Desktop {
    [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr value);
    public static byte[] Asset(string name) {
        using(var s=Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
        using(var buf=new MemoryStream()){s.CopyTo(buf);return buf.ToArray();}
    }
    [STAThread] static int Main(string[] args) {
        AppDomain.CurrentDomain.AssemblyResolve += delegate(object o,ResolveEventArgs e){
            string name=new AssemblyName(e.Name).Name;
            if(name=="Microsoft.Web.WebView2.Core"||name=="Microsoft.Web.WebView2.WinForms")return Assembly.Load(Asset(name+".dll"));
            return null;
        };
        try{SetProcessDpiAwarenessContext(new IntPtr(-4));}catch(EntryPointNotFoundException){}
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        return Host.Run(args.Length>0&&args[0]=="--check");
    }
}
static class Host{
    static int result=0;
    static Form win;
    static WebView2 web;
    static bool check;
    const string url="https://cubeflow.example/";
    public static int Run(bool test){
        check=test;
        win=new Form(){Text="CubeFlow · 魔方公式库",MinimumSize=new Size(840,640),StartPosition=FormStartPosition.CenterScreen,Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath)};
        Rectangle area=Screen.PrimaryScreen.WorkingArea;
        win.Size=new Size(Math.Min(1560,area.Width),Math.Min(980,area.Height));
        if(area.Width<1500)win.WindowState=FormWindowState.Maximized;
        if(check){win.Opacity=0;win.ShowInTaskbar=false;result=1;}
        web=new WebView2(){Dock=DockStyle.Fill};win.Controls.Add(web);
        win.Shown+=async delegate{await Open();};
        Application.Run(win);
        return result;
    }
    static void Log(string text){
        File.WriteAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"desktop-test.txt"),text);
    }
    static async Task Open(){
        try{
            string home=Path.Combine(check?AppDomain.CurrentDomain.BaseDirectory:Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),check?"test-profile":"CubeFlow");
            string loader=Path.Combine(home,"runtime-2903");
            Directory.CreateDirectory(loader);
            string lib=Path.Combine(loader,"WebView2Loader.dll");
            byte[] dll=Desktop.Asset("WebView2Loader.dll");
            if(!File.Exists(lib)||!System.Linq.Enumerable.SequenceEqual(File.ReadAllBytes(lib),dll))File.WriteAllBytes(lib,dll);
            CoreWebView2Environment.SetLoaderDllFolderPath(loader);
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(home,"Profile"));
            await web.EnsureCoreWebView2Async(env);
            var core=web.CoreWebView2;
            var ble=new CubeBle(win,core);
            win.FormClosed+=(s,e)=>ble.Dispose();
            core.Settings.IsStatusBarEnabled=false;
            core.Settings.AreDefaultContextMenusEnabled=false;
            core.Settings.AreDevToolsEnabled=false;
            core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
            core.WebResourceRequested+=(sender,e)=>{
                bool ok=e.Request.Uri==url;
                e.Response=env.CreateWebResourceResponse(new MemoryStream(ok?Desktop.Asset("app.html"):new byte[0]),ok?200:404,ok?"OK":"Not Found","Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store");
            };
            core.NavigationStarting+=(sender,e)=>{if(e.Uri!=url&&!e.Uri.StartsWith("blob:"+url))e.Cancel=true;};
            core.NewWindowRequested+=(sender,e)=>{
                e.Handled=true;
                const string project="https://github.com/YunShuiLe/CubeFlow";
                if(e.IsUserInitiated && e.Uri==project){
                    try{System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(project){UseShellExecute=true});}
                    catch(Exception){MessageBox.Show("请复制项目地址，在浏览器中打开。","CubeFlow");}
                }
            };
            if(check){
                core.NavigationCompleted+=async (sender,e)=>{
                    try{
                        string text=await core.ExecuteScriptAsync(@"(()=>{let n=document.querySelectorAll('.case').length;let tap=a=>document.querySelector('[data-act=""'+a+'""]').click();tap('chart');let steps=document.querySelectorAll('.moves button').length;tap('locate:13');let finger=document.querySelector('.actioncue').innerText.includes('右拇指');tap('cat:ZBLL');let m=document.querySelector('.count').textContent;tap('usage');let use=!!document.querySelector('dialog .route');tap('close');tap('drill');let drill=!!document.querySelector('#clockpad') && !!document.querySelector('#tmini');document.querySelector('[data-time=""full""]').click();let full=!!document.querySelector('.mix');tap('nav:daily');return [n,m,steps,finger,use,drill,full,!!document.querySelector('#goal')].join(',')})()");
                        string bluetooth=await ble.Check();
                        string panel=await core.ExecuteScriptAsync("(()=>{document.querySelector('.smartlink').click();return !!document.querySelector('dialog.smart #bleCanvas')})()");
                        Log(text+" "+bluetooth+" panel="+panel);result=text=="\"21,472,14,true,true,true,true,true\""&&panel=="true"?0:2;
                    }catch(Exception ex){Log(ex.ToString());}
                    win.Close();
                };
            }
            core.Navigate(url);
        }catch(Exception ex){
            result=3;
            if(check)Log(ex.ToString());else MessageBox.Show("无法启动 WebView2。可直接打开同目录的 CubeFlow.html。\n"+ex.Message,"CubeFlow");
            win.Close();
        }
    }
}




