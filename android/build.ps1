$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$jdk=if($env:JAVA_HOME){Join-Path $env:JAVA_HOME 'bin'}else{'C:\Program Files\Java\jdk-17\bin'}
$bt=Join-Path $PSScriptRoot 'android-15'
$platform='android-35\android.jar'
if(!(Test-Path -LiteralPath "$bt\aapt2.exe") -or !(Test-Path -LiteralPath $platform)){
    $sdk=if($env:ANDROID_HOME){$env:ANDROID_HOME}else{Join-Path $env:LOCALAPPDATA 'Android\Sdk'}
    $bt=Join-Path $sdk 'build-tools\35.0.1'
    $platform=Join-Path $sdk 'platforms\android-35\android.jar'
}
function Invoke-CubeBuild {
    param ([string]$ToolName, [string[]]$ToolArguments)
    & $ToolName @ToolArguments
    if ($LASTEXITCODE -ne 0) { throw "Build step failed: $ToolName" }
}
foreach($dir in @('work','work\assets','work\dex','work\classes','signing')){
    New-Item -ItemType Directory -Path $dir -Force | Out-Null
}
Copy-Item -LiteralPath '..\CubeFlow.html' -Destination 'work\assets\index.html' -Force
Invoke-CubeBuild "$bt\aapt2.exe" @('compile','--dir','res','-o','work\res.zip')
Invoke-CubeBuild "$bt\aapt2.exe" @('link','-o','work\base.apk','-I',$platform,'--manifest','AndroidManifest.xml','-A','work\assets','work\res.zip')
Invoke-CubeBuild "$jdk\javac.exe" @('-encoding','UTF-8','-source','8','-target','8','-classpath',$platform,'-d','work\classes','MainActivity.java','CubeBle.java')
Invoke-CubeBuild "$jdk\jar.exe" @('cf','work\code.jar','-C','work\classes','.')
Invoke-CubeBuild "$jdk\java.exe" @('-Xmx320m','-cp',"$bt\lib\d8.jar",'com.android.tools.r8.D8','--release','--min-api','26','--lib',$platform,'--output','work\dex','work\code.jar')
Push-Location -LiteralPath 'work\dex'
try {Invoke-CubeBuild "$bt\aapt.exe" @('add','..\base.apk','classes.dex')} finally {Pop-Location}
Invoke-CubeBuild "$bt\zipalign.exe" @('-p','-f','4','work\base.apk','work\aligned.apk')
$passFile=Join-Path $PSScriptRoot 'signing\pass.dpapi'
$ks=Join-Path $PSScriptRoot 'signing\cubeflow.p12'
if(!(Test-Path -LiteralPath $passFile)){
    if(Test-Path -LiteralPath $ks){throw 'Signing credentials unavailable'}
    $bytes=New-Object byte[] 30
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $secret=ConvertTo-SecureString -String ([Convert]::ToBase64String($bytes)) -AsPlainText -Force
    ConvertFrom-SecureString $secret | Set-Content -LiteralPath $passFile
}
$secret=Get-Content -LiteralPath $passFile | ConvertTo-SecureString
$env:CUBEFLOW_BUILD_PASS=[System.Net.NetworkCredential]::new('cubeflow',$secret).Password
try {
    if(!(Test-Path -LiteralPath $ks)){
        Invoke-CubeBuild "$jdk\keytool.exe" @('-genkeypair','-alias','cubeflow','-keystore',$ks,'-storetype','PKCS12','-storepass:env','CUBEFLOW_BUILD_PASS','-dname','CN=CubeFlow','-keyalg','RSA','-keysize','3072','-validity','12000','-noprompt')
    }
    Invoke-CubeBuild "$jdk\java.exe" @('-jar',"$bt\lib\apksigner.jar",'sign','--ks',$ks,'--ks-pass','env:CUBEFLOW_BUILD_PASS','--ks-key-alias','cubeflow','--out','CubeFlow.apk','work\aligned.apk')
} finally { Remove-Item Env:\CUBEFLOW_BUILD_PASS -ErrorAction SilentlyContinue }
Invoke-CubeBuild "$jdk\java.exe" @('-jar',"$bt\lib\apksigner.jar",'verify','--verbose','CubeFlow.apk')
Invoke-CubeBuild "$bt\zipalign.exe" @('-c','4','CubeFlow.apk')
Invoke-CubeBuild "$bt\aapt.exe" @('dump','badging','CubeFlow.apk')
