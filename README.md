# dingtalk-field-checkin-autox

基于 AutoX.js v6 的 Android 钉钉外勤打卡脚本。排程和打卡分别由两个脚本负责。

- `dingtalk_schedule.js` 在工作日 08:20 为当天创建一次性任务。上班时间从 08:30–08:59 抽取，下班时间从 18:00–18:29 抽取。同一周内，同一班次的时间互不重复。
- `dingtalk_checkin.js` 负责唤醒手机、打开钉钉考勤页、填写外勤备注并核对提交按钮。预演模式会在提交前停止。

## 使用方法

1. 将两个脚本放入手机的 `/sdcard/脚本/` 目录。
2. 在 AutoX.js 中开启无障碍服务，并按需授予屏幕捕获权限。
3. 在 `dingtalk_checkin.js` 中配置外勤备注，先通过预演检查本机的考勤页面。
4. 将 `TEST_SHIFT` 恢复为空字符串，再运行一次 `dingtalk_schedule.js` 注册工作日排程。

## 验证状态

已在小米 K20 Pro、Android 12 和 AutoX.js v6.6.8 上验证任务注册、重复运行去重和下班打卡预演。随机定时触发后的无人值守提交仍待真机确认。
