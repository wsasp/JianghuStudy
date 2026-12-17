# 成长手账 · 正式版

PWA 和安卓 APK 共享界面、主题和学习逻辑。每台设备独立保存数据。首次使用时，家长填写学生姓名、设置 6 位 PIN 并选择主题，默认选中武侠风。新档案的首页带有中考倒计时和三段备考示例，家长可在「数据管理」调整或关闭两项配置。

输入 PIN 进入家长模式后，右上角会显示「主题」。退出家长模式后，孩子继续使用家长选择的主题。

## 电脑预览

Windows 双击项目根目录的 [启动成长手账.cmd](../启动成长手账.cmd)，脚本会打开 [本机 PWA](http://127.0.0.1:4173/)。服务已在运行时会直接打开页面。关闭启动脚本的窗口可以停止它启动的服务。

电脑版的离线状态和安装入口位于侧栏底部。点击左下角的学生姓名或头像可进入「数据管理」，手机窄屏点击右上角的学生头像。家长可从「学生档案」修改学生姓名。运动打卡和本周目标位于武侠风的「习武」页、彩蛋乐园的「运动」页。

也可以在此目录手动构建并启动预览。

```powershell
npm ci
npm run build
npm run preview
```

本机预览和家庭局域网地址各自保存数据。正式使用时，请从同一个固定地址安装和更新。

## 在家庭 Wi-Fi 上安装 PWA

1. 在路由器中给电脑保留一个固定的局域网 IPv4 地址。以下把 `192.168.1.50` 作为示例，请换成电脑的地址。
2. 在 Windows 上安装 [mkcert](https://github.com/FiloSottile/mkcert)，然后在此目录运行以下命令。它们为此地址生成 HTTPS 证书，并将公开的根证书转换成苹果设备可安装的 `.cer` 文件。

   ```powershell
   $env:CAROOT = Join-Path $env:LOCALAPPDATA 'JianghuStudy/pwa-ca'
   mkcert -install
   New-Item -ItemType Directory -Force .certs | Out-Null
   mkcert -cert-file .certs/lan.pem -key-file .certs/lan-key.pem 192.168.1.50
   $studyCa = Join-Path (mkcert -CAROOT) 'rootCA.pem'
   node -e "const { X509Certificate } = require('node:crypto'); const fs = require('node:fs'); fs.writeFileSync('.certs/jianghu-local-ca.cer', new X509Certificate(fs.readFileSync(process.argv[1])).raw)" $studyCa
   npm run serve:lan -- --host 192.168.1.50 --port 8443 --cert .certs/lan.pem --key .certs/lan-key.pem
   ```

   交付时已为本机的 `192.168.1.251` 生成证书。如果该地址仍有效，可直接使用 `.certs` 中的文件，按上述 `CAROOT` 设置让 Windows 信任同一证书。

3. 将 `.certs/jianghu-local-ca.cer` 传到自家的 iPhone 和 iPad，安装证书描述文件。在「设置 → 通用 → 关于本机 → 证书信任设置」中启用该根证书的完全信任。证书私钥留在电脑上。 [Apple 证书信任指南](https://support.apple.com/en-us/102390)
4. 在同一 Wi-Fi 下打开 `https://192.168.1.50:8443/`。苹果设备用 Safari 选择「添加到主屏幕」，电脑使用 Edge 或 Chrome 安装。保持安装服务运行，从已安装的主屏幕图标或电脑应用入口打开后再设置学生档案和家长 PIN。等应用显示「离线资源已就绪」，再关闭安装服务验证离线启动。
5. 更新时重新运行 `npm run build`，再用相同的 IP 和端口启动安装服务。应用提示有新版本时，保存当前操作再选择「重新打开应用」。

若手机连不上，先确认手机和电脑处在同一个家庭网络，并在 Windows 防火墙的专用网络上允许访问安装端口。

## 安装和构建安卓 APK

将 [JianghuStudy-1.0.3.apk](release/JianghuStudy-1.0.3.apk) 传到安卓手机或平板，打开并安装。已有版本可直接覆盖安装。首次安装按系统提示允许当前文件管理器安装此 APK。安装完成后可断网首次启动。

重新打包需要 JDK 21、Android SDK Platform 36 和 Build-Tools 36.0.0。在 PowerShell 7 中按实际路径运行下面的命令。

```powershell
& .\scripts\build-apk.ps1 -JavaHome 'D:\Android\Android Studio2025\jbr' -AndroidSdk 'D:\Android\SDK'
```

脚本构建并验证签名后把 APK 放进 `release`。签名文件和密码保存在当前 Windows 用户的 `%LOCALAPPDATA%\JianghuStudy\signing`。后续覆盖安装需沿用这份签名。

## 备份与恢复

解锁家长模式，在「数据管理 → 数据备份」导出 JSON。苹果设备可用分享菜单保存到「文件」。将文件带到另一台设备，先完成新设备的学生档案和 PIN 设置，再选择备份并确认替换。本机 PIN 会保留，备份会恢复主题、学生配置和学习记录。忘记 PIN 时，清除应用数据前请确认手头有备份。

## 回归验证

```powershell
npm test
npx playwright install chromium
npm run build
npm run test:pwa
```

本次构建已验证 Chrome 和 WebKit 断网重开，及 Android 15 模拟器飞行模式下的安装后启动、重启和大屏横竖屏。通过模拟器系统文件选择器导入 PWA 的 JSON，再将修改后的备份导回断网的 PWA，记录与积分一致。iPhone 和 iPad 的证书信任与主屏幕安装仍待真机验收。
