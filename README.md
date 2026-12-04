# ZeroTier for KSU

[![GitHub Release](https://img.shields.io/github/v/release/BROBIRD/ZeroTierForKSU)](https://github.com/BROBIRD/ZeroTierForKSU/releases)
[![GitHub Download](https://img.shields.io/github/downloads/BROBIRD/ZeroTierForKSU/total)](https://github.com/BROBIRD/ZeroTierForKSU/releases)

基于KSU WEBUI实现的Zertier客户端，同时支持部分ZerotierOne服务端功能，仅支持老版API(legacy-central-api)，需要自行准备[API Token](https://docs.zerotier.com/tokens/#legacy-central-api-token)。

支持自建根服务器(第三方 Planet / Private Root Servers)，可在 WebUI 中管理第三方 Planet 文件(增删改查、复制、编辑、应用、还原)。

Magisk需要搭配[5ec1cff/KsuWebUIStandalone](https://github.com/5ec1cff/KsuWebUIStandalone)使用。

自1.14.0之后KSU版本需要在`11928`以上才能正常使用UI

## 分支说明

新的版本开发在dev分支，发布版本请切换到main分支或打tag后使用 `build all` workflow 构建。

## 安装包说明

每个 Release 提供两种工具链构建的模块包，均包含 arm64/arm 架构：

| 包名 | 工具链 | 说明 |
| :--- | :--- | :--- |
| `ZeroTierForKSU-GCC-arm64-*.zip` | GCC | aarch64 交叉编译，静态链接 Linux syscall，兼容性最好 |
| `ZeroTierForKSU-GCC-arm-*.zip` | GCC | armv7-a 交叉编译 |
| `ZeroTierForKSU-GCC-SSO-arm64-*.zip` | GCC | 带 SSO(zeroidc) 支持 |
| `ZeroTierForKSU-NDK-arm64-*.zip` | NDK | Android NDK (bionic) 构建，需 Android 9.0(api 28) 以上 |
| `ZeroTierForKSU-NDK-arm-*.zip` | NDK | Android NDK 构建，需 Android 9.0(api 28) 以上 |
| `ZeroTierForKSU-NDK-SSO-arm64-*.zip` | NDK | 带 SSO(zeroidc) 支持 |

编译方式与构建补丁参考 [eventlOwOp/zerotier-magisk](https://github.com/eventlOwOp/zerotier-magisk) (见 `build/patch.py`)。

## 免责声明

本项目不对以下情况负责：设备变砖、SD 卡损坏或 SoC 烧毁。

## 模块截图

<table>
  <tr>
    <td><img src="./imgs/Dashboard.png"/></td>
    <td><img src="./imgs/Dashboard-Moons.png"/></td>
    <td><img src="./imgs/Local.png"/></td>
  </tr>
  <tr>
    <td><img src="./imgs/Local-Peers.png"/></td>
    <td><img src="./imgs/Local-Settings.png"/></td>
    <td><img src="./imgs/Central.png"/></td>
  </tr>
  <tr>
    <td><img src="./imgs/Central-Peers.png"/></td>
    <td><img src="./imgs/Central-Settings.png"/></td>
    <td><img src="./imgs/Settings.png"/></td>
  </tr>
</table>

## 一些可选操作说明

### 文件说明

#### Zerotier数据目录:`/data/adb/zerotier`；在该目录下创建以下文件可以做到

  创建文件`/data/adb/zerotier/KEEP_ON_UNINSTALL`，卸载模块可保留数据目录

  创建文件`/data/adb/zerotier/MANUAL`，关闭开机自启

  创建文件`/data/adb/zerotier/ALLOW_9993`，iptables放行UDP 9993入端口
  
  创建文件`/data/adb/zerotier/ROUTER_RULE_NEW`，zerotier流量路由模式改为新建路由规则表，删除该文件则是提升main表优先级模式

### 第三方 Planet 说明

  使用 WebUI 「设置 → 管理第三方 Planet」即可完成添加、编辑、复制、删除、应用、还原；也可以直接操作文件:

  第三方 Planet 文件保存于 `/data/adb/zerotier/planets/` 目录(每个文件形如 `myroots.planet`)

  应用某个 Planet 时，官方默认 planet 会自动备份为 `/data/adb/zerotier/planet.default`，并重启服务生效；`还原` 则使用该备份覆盖当前 planet

  也可以手动替换 `/data/adb/zerotier/planet` 为自己的 planet 文件后重启服务

### 节点身份备份说明

  使用 WebUI 「设置 → 节点身份备份」可以导出/导入 `identity.public`、`identity.secret`、`authtoken.secret`:

  `identity.secret` 决定 10 位节点地址。重装模块或迁移设备前先导出，之后导入即可恢复原节点身份——已加入的网络保持授权状态，无需逐个重新认证

  导入时当前文件会自动保留带时间戳的备份(如 `identity.secret.bak.20260101120000`)，导入 `identity.secret` 会二次确认并自动重启服务

  也可以直接备份/恢复 `/data/adb/zerotier/` 下的身份文件(注意 `identity.secret` 权限应为 600)

### 执行脚本说明

### **执行所有脚本都需要带全路径/Executing all scripts requires a full path**

```Shell
  sh /data/adb/modules/ZeroTierForKSU/zerotier-cli # 同官方
  sh /data/adb/modules/ZeroTierForKSU/zerotier-idtool # 同官方
  sh /data/adb/modules/ZeroTierForKSU/zerotier.inotify # 监听/data/adb/zerotier/state目录，用于启动服务。
```

#### ZeroTier for KSU - zerotier.sh
```Shell
Usage:
  zerotier.sh options

Options:
  -h                                         -- Show this message.
  start                                      -- Start Zerotier Service
  restart                                    -- Retart Zerotier Service
  stop                                       -- Stop Zerotier Service
  status                                     -- Show Node Status
  token                                      -- Show Local Service Token
  apiToken                                   -- Show Remote Service apiToken
  inotifyd                                   -- Start inotifyd Service

Example:
  sh zerotier.sh -h
  sh zerotier.sh start
  sh zerotier.sh restart
  sh zerotier.sh stop
  sh zerotier.sh status
  sh zerotier.sh token
  sh zerotier.sh apiToken
  sh zerotier.sh inotifyd

```
#### ZeroTier for KSU - api.sh
```shell 

Usage:
  api.sh <api_type> [options]

Options:
  -h                                            -- Show this message.
  <api_type>   local/central
    local
      status                                    -- Show Node Status
      service                                    -- Manage Zerotier-One Service Status
        action     value:[ start | stop ]
      network                                   -- When the action is "list", "networkid" and "bodydata" are optional. When the action is "leave", "bodydata" is optional. When the action is "join", "networkid" and "bodydata" are required.
        action     value:[ list | leave | join ]
        networkid  value:[ networkid ](optional)
        bodydata   value:[ JSON object ](optional)
      peer                                      -- All the nodes your node knows about
      firewall                                  -- Control the firewall to allow traffic into port 9993
        action     value:[ A | D ]
      router                                    -- Set the Zerotier traffic routing method
        router     value:[ routing  | main ]
        action     value:[ A | D ]
      moon                                      -- Join Private Root Servers
        action     value:[ orbit | deorbit ]
        moonid     value:[ moonid ]
    central
      status                                    -- Show Center Status
      network                                   -- When the action is "list", "networkid" and "bodydata" are optional. When the action is "remove", "bodydata" is optional. When the action is "add", No parameters are required. When the action is "modify", "networkid" and "bodydata" are required.
        action     value:[ list | remove | add | modify ]
        networkid  value:[ networkid ](optional)
        bodydata   value:[ JSON object ](optional)
      member                                    -- When the action is "list", "bodydata" and "memberID" are optional. When the action is "remove", "bodydata" is optional. When the action is "modify", "networkid", "memberID" and "bodydata" are required.
        action     value:[ list | remove | modify ]
        networkid  value:[ networkid ] (optional)
        memberID   value:[ memberID ] (optional)
        bodydata   value:[ JSON object ] (optional)
    apiToken                                    -- Manage the tokenAuth for accessing the central API
      action       value:[ show | update ]
      key          value:[ apiToken ]
    dns                                         -- Manage the custom DNS servers for curl
      action       value:[ show | update ]
      servers      value:[ dns_servers ]
    planet                                      -- Manage third-party planet files (Private Root Servers)
      action       value:[ list | show | add | edit | copy | delete | apply | restore ]
      name         value:[ planet_name ] (without ".planet" extension)
      data         value:[ base64 encoded planet content ] (required by add/edit)

Example:
  help
    sh api.sh -h

  local
    sh api.sh local status
    sh api.sh local service start
    sh api.sh local service stop
    sh api.sh local peer
    sh api.sh local firewall A
    sh api.sh local firewall D
    sh api.sh local router routing A 
    sh api.sh local router routing D 
    sh api.sh local router main A
    sh api.sh local router main D
    sh api.sh local moon orbit yourMoonid
    sh api.sh local moon deorbit yourMoonid
    sh api.sh local network list
    sh api.sh local network leave yourNetworkid (suggest: use command `zerotier-cli leave yourNetworkid`)
    sh api.sh local network join  yourNetworkid {} (suggest: use command `zerotier-cli join yourNetworkid`)

  central
    sh api.sh central status
    sh api.sh central network list
    sh api.sh central network remove yourNetworkid
    sh api.sh central network add
    sh api.sh central network modify yourNetworkid {}
    sh api.sh central member list yourNetworkid
    sh api.sh central member remove yourNetworkid memberID
    sh api.sh central member modify yourNetworkid memberID '{"hidden":false,"config":{"authorized":true}}'

  apiToken
    sh api.sh apiToken show
    sh api.sh apiToken update xxxxxxxxx

  dns
    sh api.sh dns show
    sh api.sh dns update 1.1.1.1,8.8.8.8

  planet
    sh api.sh planet list
    sh api.sh planet show myPlanet
    sh api.sh planet add myPlanet <base64 of planet file>
    sh api.sh planet edit myPlanet <base64 of planet file>
    sh api.sh planet copy myPlanet myPlanet2
    sh api.sh planet delete myPlanet
    sh api.sh planet apply myPlanet
    sh api.sh planet restore
```

## 感谢以下连接提供的帮助，顺序不分先后

- [是否有可能 Zerotier-One 直接在 Android 设备上运行? - V2EX](https://v2ex.com/t/863131)
- [Android以太网和WIFI完美共存](https://blog.csdn.net/G_Rookie/article/details/109679262)
- [Network Management in Android: Routing](https://yotam.net/posts/network-management-in-android-routing/)
- [vant-ui/vant-demo](https://github.com/vant-ui/vant-demo/tree/master/vant/vite)
- [zfdx123/build-k40-ksu](https://github.com/zfdx123/build-k40-ksu)
- [eventlOwOp/zerotier-magisk](https://github.com/eventlOwOp/zerotier-magisk) (GCC/NDK 构建方式与补丁来源)
- [linuxscreen/ZeroTierOneForMagisk](https://github.com/linuxscreen/ZeroTierOneForMagisk)
- [taamarin/box_for_magisk](https://github.com/taamarin/box_for_magisk/blob/master/box/scripts/box.inotify)
- [stunnel/static-curl](https://github.com/stunnel/static-curl)
- [tiann/KernelSU](https://github.com/tiann/KernelSU)
- [shell脚本如何优雅的打印帮助信息](https://blog.csdn.net/lhl_blog/article/details/107409694)
