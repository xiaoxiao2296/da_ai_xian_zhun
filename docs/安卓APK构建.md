# 安卓 APK 构建

项目使用 Capacitor 将 Vite 游戏资源封装为原生 Android 应用。游戏固定横屏显示，启动时隐藏系统导航栏并保持屏幕常亮，安装后无需浏览器或服务器即可游玩。

## 环境要求

- Node.js 18+
- JDK 21（Capacitor Android 8 使用 Java 21 编译）
- Android SDK Platform 36
- Android SDK Build-Tools 36.1.0

## 构建可安装 Debug APK

在项目根目录执行（Windows PowerShell 中保留 `cmd /c`）：

```powershell
$env:JAVA_HOME='C:\Users\<用户名>\Java\jdk-17'
$env:ANDROID_HOME='C:\Users\<用户名>\Android\Sdk'
cmd /c "npm run android:apk"
```

生成文件：

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

该 Debug APK 已使用调试签名，可直接传到手机安装。若通过 USB 调试安装：

```powershell
& "$env:ANDROID_HOME\platform-tools\adb.exe" install -r android\app\build\outputs\apk\debug\app-debug.apk
```

## 更新网页代码后

再次执行 `cmd /c "npm run android:apk"`。脚本会先运行 TypeScript 检查和 Vite 生产构建，再执行 `cap sync android`，最后生成最新 APK。

## 发布版

`cmd /c "npm run android:release"` 会生成未配置发布密钥的 Release 构建。正式分发前应在 Android Studio 或 Gradle 中配置自己的签名 keystore；不要把 keystore 或密码提交到仓库。
