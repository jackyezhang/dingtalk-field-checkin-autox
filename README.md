<h1 align="center">钉钉外勤打卡 · AutoX.js</h1>

<p align="center">
  Android 外勤打卡脚本，支持工作日随机排程、熄屏唤醒和提交前预演。
</p>

<p align="center">
  <img alt="AutoX.js 6.6.8" src="https://img.shields.io/badge/AutoX.js-6.6.8-blue">
  <img alt="Android 12 实测" src="https://img.shields.io/badge/Android-12%20实测-green">
</p>

<p align="center">
  <a href="#功能概览">功能概览</a> ·
  <a href="#快速开始">快速开始</a> ·
  <a href="#排程规则">排程规则</a> ·
  <a href="#真机验证">真机验证</a>
</p>

## 功能概览

| 脚本 | 用途 |
|---|---|
| `dingtalk_schedule.js` | 生成工作日的一次性打卡任务，同一周内各班次的时间不重复 |
| `dingtalk_checkin.js` | 唤醒手机、打开钉钉考勤页、填写备注并核对提交按钮 |

## 快速开始

1. 将两个脚本复制到手机的 `/sdcard/脚本/`。
2. 在 AutoX.js 中开启无障碍服务，按需授予屏幕捕获权限。
3. 配置外勤备注，将 `TEST_SHIFT` 设为 `"上班打卡"` 或 `"下班打卡"`，先手动预演。
4. 预演完成后将 `TEST_SHIFT` 恢复为 `""`，运行一次 `dingtalk_schedule.js` 注册排程。

## 排程规则

| 班次 | 抽取范围 |
|---|---|
| 上班 | 08:30–08:59 |
| 下班 | 18:00–18:29 |

每个工作日 08:20 创建当天任务。当天重跑排程会复用已抽中的时间。

## 真机验证

已在小米 K20 Pro、Android 12 和 AutoX.js v6.6.8 上验证任务注册、
重复运行去重，以及下班预演中的备注填写和提交按钮识别。
随机定时触发后的实际提交仍待真机确认。
