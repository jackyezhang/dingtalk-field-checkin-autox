<h1 align="center">钉钉外勤打卡 · AutoX.js</h1>

<p align="center">Android 外勤打卡脚本，支持工作日随机排程、熄屏唤醒和提交前预演。</p>

<p align="center">
  <img alt="AutoX.js 6.6.8" src="https://img.shields.io/badge/AutoX.js-6.6.8-blue">
  <img alt="Android 12 真机验证" src="https://img.shields.io/badge/Android-12%20%E7%9C%9F%E6%9C%BA%E9%AA%8C%E8%AF%81-green">
</p>

<p align="center">
  <a href="#演示截图">演示截图</a> · <a href="#快速开始">快速开始</a> ·
  <a href="#排程规则">排程规则</a> · <a href="#配置说明">配置说明</a> ·
  <a href="#真机验证">真机验证</a> · <a href="#常见问题">常见问题</a>
</p>

## 演示截图

| 钉钉外勤打卡入口 | AutoX.js 定时任务 |
| :---: | :---: |
| <img src="./docs/images/checkin-preview.png" alt="钉钉外勤下班打卡按钮" width="280"> | <img src="./docs/images/autox-scheduled-tasks.png" alt="AutoX.js 排程任务和一次性打卡任务" width="420"> |

<details>
<summary>查看 AutoX.js 脚本列表</summary>

<p><img src="./docs/images/autox-script-list.png" alt="AutoX.js 中的两个脚本" width="500"></p>

</details>

## 功能概览

| 脚本 | 用途 |
| --- | --- |
| [dingtalk_schedule.js](./dingtalk_schedule.js) | 保存一周的随机计划，为当天创建一次性任务，重复运行时复用已抽中的时间。 |
| [dingtalk_checkin.js](./dingtalk_checkin.js) | 唤醒手机，进入钉钉外勤打卡页，填写备注并核对提交按钮。 |

## 快速开始

**运行环境**为 Android、AutoX.js v6.6.8 和已登录的钉钉。手机需要能在钉钉里使用真实定位并进入外勤打卡页面。

1. 将两个 `.js` 文件放到手机的 `/sdcard/脚本/`，并确认它们出现在 AutoX.js 文件列表中。
2. 在 Android 设置中开启 AutoX.js 无障碍服务。首次运行时，如系统弹出屏幕捕获请求，在手机上授权。
3. 编辑 `dingtalk_checkin.js`，填写 `REMARK_TEXT`，将 `TEST_SHIFT` 设为 `"上班打卡"` 或 `"下班打卡"`，然后手动运行。选择钉钉当前显示的班次，确认日志出现「预演通过」。
4. 把 `TEST_SHIFT` 改回 `""` 并保存。手动运行一次 `dingtalk_schedule.js`，在 AutoX.js 的「管理 → 定时任务」查看排程和当天尚未到点的打卡任务。

## 排程规则

工作日 **08:20** 使用手机本地时间生成当天任务。每个班次从 30 个分钟候选中抽取。同一周内，上班时间各不相同，下班时间也各不相同。

| 班次 | 候选范围 | 候选数 |
| --- | --- | --- |
| 上班 | 08:30–08:59 | 30 |
| 下班 | 18:00–18:29 | 30 |

- 同一天重复运行排程会复用已保存的随机时间。同一天已经过去的时刻会跳过。
- 当前按周一至周五运行。法定节假日和调休需要按实际班表处理。
- 首次迁移时，脚本会移除指向同一打卡脚本、且时间匹配代码中已知旧时段的循环任务。

## 配置说明

| 参数 | 文件 | 说明 |
| --- | --- | --- |
| `REMARK_TEXT` | `dingtalk_checkin.js` | 钉钉外勤备注。当前 K20 Pro 的截图验证模板对应代码默认备注，修改后需要重新预演确认。 |
| `TEST_SHIFT` | `dingtalk_checkin.js` | 填班次名称进入预演，流程停在提交前。留空启用正式模式。 |
| `ENABLE_SCREEN_FALLBACK` | `dingtalk_checkin.js` | 无障碍控件缺失时使用截图识别。当前模板对应 K20 Pro 的 1080 × 2340 深色界面。 |
| `UNLOCK_PIN` | `dingtalk_checkin.js` | 可选的数字锁屏密码。滑动解锁可留空，公开仓库请保留空值。 |
| `AUTO_CONFIRM_EARLY` | `dingtalk_checkin.js` | 默认关闭。启用后允许脚本处理能通过控件识别的早退确认弹窗。 |

若调整班次时间范围，请同步修改两个脚本内的排程和允许执行时段。

## 真机验证

| 项目 | 状态 |
| --- | --- |
| K20 Pro · Android 12 · AutoX.js v6.6.8 | 已验证任务注册、重复排程去重、熄屏定时触发和钉钉导航。 |
| 下班预演 | 已验证自动填写备注，并通过截图核对备注、班次和提交按钮。 |
| 正式提交 | 曾通过 ADB 辅助提交并核对钉钉记录。随机定时触发后的无人值守提交仍待真机确认。 |
| 小米 8 · MIUI | 曾验证深度休眠下任务触发。测试时锁屏未自动解除，完整流程尚未通过。 |

## 常见问题

**定时任务触发了，脚本却立即退出。** 查看 AutoX.js 日志和手机时间，确认触发时刻落在脚本允许执行的班次时段内。

**亮屏后停在锁屏。** 先用熄屏预演检查当前系统能否滑动解锁。MIUI 的距离感应提示或锁屏密码可能挡住后续操作。

**绿色按钮可见，日志却提示无法识别。** 检查截图权限、屏幕分辨率、主题和钉钉页面布局。部分钉钉 H5 控件只在屏幕上可见，需要截图兜底路径才能识别。系统或钉钉更新后，重新预演可确认模板是否仍适用。

**脚本提示已点击提交。** 在钉钉考勤页核对当班的「已打卡」状态和记录时间。
