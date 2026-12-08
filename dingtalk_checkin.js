/**
 * 钉钉外勤定时自动打卡脚本 (AutoX.js v6.6.8 适配版 - 修复两行文字及H5按钮点击)
 * 适配设备：小米 K20 Pro (类原生 Pixel 12 / Android 12)
 */

// ================= 用户自定义配置区 =================
const REMARK_TEXT = "淮北工厂";     // 必填备注内容
const UNLOCK_PIN = "";              // 锁屏数字密码（如 "123456"）；无密码/滑动解锁留空 ""
const MAX_WAIT_TIME = 45000;        // 考勤页等待定位及按钮加载的最长时间（毫秒）
// dingtalk_schedule.js 在下列范围内为工作日安排执行时间。
const CHECK_IN_WINDOWS = [
    { label: "上班打卡", start: "08:30", end: "08:59" },
    { label: "下班打卡", start: "18:00", end: "18:29" }
];
const WORK_DAYS = [1, 2, 3, 4, 5]; // 手机本地时间，0 表示周日
const TEST_SHIFT = ""; // 可填 "上班打卡" 或 "下班打卡" 预演到提交前；留空按定时任务正式运行
const AUTO_CONFIRM_EARLY = false;  // 仅确认具有明确“早退”提示的打卡弹窗
const ENABLE_SCREEN_FALLBACK = true; // H5 控件缺失时使用，系统需授予屏幕捕获权限
const SHOW_CONSOLE = false;        // 联调时可打开；悬浮窗可能遮住钉钉控件
const NAVIGATION_ATTEMPTS = 2;
const UNLOCK_ATTEMPTS = 2;
const CIRCLE_X = 0.5;              // K20 Pro 1080×2340 真机截图：圆心约 (540, 1370)
const CIRCLE_Y = 0.585;
const REMARK_X = 0.21;             // 详情页未弹出键盘时，提示文字所在位置
const REMARK_Y = 0.832;
// 真机深色主题 1080×2340 截图中，系统粘贴菜单与“下”字的亮像素采样。
const PASTE_MASK = "000000000000000000000000000000000000000001110100000010000101010000000011011101100011100001110100000000000111010000100000011100000000000000000000000000000000000000111010111100000000000000000";
const OFF_DUTY_MASK = "000000000000000000000000000000000011111111111110000000001000000000000000100000000000000011100000000000001000110000000000100000000000000010000000000000001000000000000000100000000000000000000000";
const ON_DUTY_MASK = "000000000000000000000000000000000000000010000000000000001000000000000000100000000000000011111100000000001000000000000000100000000000000010000000000000001000000000000000000000000000000000000000";
const REMARK_MASK = "000000000000000000000000000000000000000000000000001100000111010000110000000001000011000100000100001100000000010001110000000001000111000000000100001100001000010000100001000000000000000000000000";
// ===================================================

function scheduledCheckIn(now) {
    if (WORK_DAYS.indexOf(now.getDay()) === -1) return null;
    const time = ("0" + now.getHours()).slice(-2) + ":" + ("0" + now.getMinutes()).slice(-2);
    for (let i = 0; i < CHECK_IN_WINDOWS.length; i++) {
        var shift = CHECK_IN_WINDOWS[i];
        if (time >= shift.start && time <= shift.end) return shift;
    }
    return null;
}

/**
 * 1. 唤醒屏幕并解锁
 */
function wakeAndUnlockOnce() {
    if (!device.isScreenOn()) {
        log("屏幕处于熄灭状态，正在唤醒...");
        device.wakeUp();
        sleep(1500);
    }

    let keyguardManager = context.getSystemService(context.KEYGUARD_SERVICE);
    if (keyguardManager && keyguardManager.inKeyguardRestrictedInputMode()) {
        log("检测到锁屏界面，执行上滑解锁...");
        let w = device.width;
        let h = device.height;
        swipe(w / 2, h * 0.8, w / 2, h * 0.2, 400);
        sleep(1200);

        if (UNLOCK_PIN !== "") {
            for (let i = 0; i < UNLOCK_PIN.length; i++) {
                let digit = UNLOCK_PIN[i];
                let keyBtn = text(digit).findOne(1500) || desc(digit).findOne(1500);
                if (keyBtn) {
                    keyBtn.click();
                    sleep(300);
                }
            }
            let enterBtn = descMatches(/(Enter|确定|完成|KeyguardEnter)/).findOne(1000);
            if (enterBtn) enterBtn.click();
            sleep(1200);
        }
    }
    return !keyguardManager || !keyguardManager.inKeyguardRestrictedInputMode();
}

/**
 * 2. 启动钉钉并点击右上角 [打卡] 快捷入口
 */
function navigateToCheckIn() {
    log("正在调起钉钉...");
    launch("com.alibaba.android.rimet");
    sleep(4500);

    // 如果已经在考勤页或外勤详情页
    if (currentPackage() === "com.alibaba.android.rimet" && (isFieldDetail() || isAttendancePage())) {
        return true;
    }

    // 若在二级页面则退回首页
    let retryBack = 0;
    while (!text("消息").exists() && !text("工作台").exists() && retryBack < 4) {
        back();
        sleep(1500);
        if (currentPackage() !== "com.alibaba.android.rimet") {
            launch("com.alibaba.android.rimet");
            sleep(4000);
        }
        retryBack++;
    }

    let msgTab = text("消息").findOne(2000);
    if (msgTab) {
        clickWidget(msgTab);
        sleep(800);
    }

    // 点击首页右上角“打卡”快捷入口
    let topPunchShortcut = text("打卡").boundsInside(0, 0, device.width, device.height * 0.35).findOne(4000);
    if (topPunchShortcut) {
        log("点击首页右上角 [打卡]...");
        return clickWidget(topPunchShortcut);
    }

    // 兜底：工作台 -> 考勤打卡
    let workTab = text("工作台").findOne(3000);
    if (workTab) {
        clickWidget(workTab);
        sleep(2000);
        let checkInEntry = text("考勤打卡").findOne(4000);
        if (checkInEntry) {
            return clickWidget(checkInEntry);
        }
    }
    return false;
}

/**
 * 3. 执行外勤两步打卡：点绿色大圆圈 -> 填备注“淮北工厂” -> 点底部绿色提交按钮
 */
function isFieldDetail() {
    return text("外勤打卡").boundsInside(0, 0, device.width, Math.round(device.height * 0.15)).exists() ||
        text("我的位置").exists() ||
        text("请填写备注").exists() ||
        textMatches(/备注\s*[（(]\s*必填\s*[）)]/).exists();
}

function isAttendancePage() {
    // 三个原生底栏条目在 H5 内容未暴露时仍可从真机控件树读取。
    const bottom = Math.round(device.height * 0.85);
    return ["打卡", "统计", "设置"].every(function (label) {
        return text(label).boundsInside(0, bottom, device.width, device.height).exists();
    });
}

function waitForAttendancePage() {
    const deadline = Date.now() + 8000;
    do {
        if (currentPackage() === "com.alibaba.android.rimet" && (isFieldDetail() || isAttendancePage())) {
            return true;
        }
        sleep(400);
    } while (Date.now() < deadline);
    return false;
}

function greenCircleCenter() {
    const frame = captureScreen();
    if (!frame || frame.getWidth() !== device.width || frame.getHeight() !== device.height) return null;
    const x = Math.round(device.width * CIRCLE_X);
    const y = Math.round(device.height * CIRCLE_Y);
    // 取文字两侧的四个背景采样，排除灰色“无法打卡”按钮及单个绿色图标。
    const dx = Math.round(device.width * 0.12);
    const dy = Math.round(device.height * 0.04);
    const samples = [[x - dx, y - dy], [x - dx, y + dy], [x + dx, y - dy], [x + dx, y + dy]];
    const green = samples.every(function (point) {
        const color = images.pixel(frame, point[0], point[1]);
        return colors.green(color) >= 135 && colors.green(color) - colors.red(color) >= 65 &&
            colors.green(color) - colors.blue(color) >= 15;
    });
    return green ? { x: x, y: y } : null;
}

function detailHasGreenBar() {
    if (!isFieldDetail() || currentPackage() !== "com.alibaba.android.rimet") return false;
    const frame = captureScreen();
    if (!frame || frame.getWidth() !== 1080 || frame.getHeight() !== 2340) return false;
    return [160, 225, 855, 920].every(function (x) {
        const color = images.pixel(frame, x, 2122);
        return colors.green(color) >= 135 && colors.green(color) - colors.red(color) >= 65 &&
            colors.green(color) - colors.blue(color) >= 15;
    });
}

function matchesLightPixels(frame, left, top, width, height, mask) {
    if (!frame || frame.getWidth() !== 1080 || frame.getHeight() !== 2340) return false;
    let similar = 0;
    let expected = 0;
    let actual = 0;
    for (let i = 0; i < mask.length; i++) {
        var x = left + Math.round((i % 16) * width / 16);
        var y = top + Math.round(Math.floor(i / 16) * height / 12);
        var color = images.pixel(frame, x, y);
        var bright = colors.red(color) > 195 && colors.green(color) > 195 && colors.blue(color) > 195;
        if (bright) actual++;
        if (mask[i] === "1") {
            expected++;
            if (bright) similar++;
        }
    }
    return similar >= expected * 0.82 && similar >= actual * 0.8;
}

function pasteVisualRemark() {
    if (!detailHasGreenBar()) return false;
    const x = Math.round(device.width * REMARK_X);
    const y = Math.round(device.height * REMARK_Y);
    const previous = getClip();
    try {
        setClip(REMARK_TEXT);
        longClick(x, y);
        const pasteItem = text("粘贴").findOne(1800) || desc("粘贴").findOne(1000);
        // 截屏授权可能只返回钉钉内容，漏掉独立绘制的编辑菜单。
        // 此坐标仅用于预演，位于备注区域，与底部提交按钮分开。
        const menuVisible = !pasteItem && matchesLightPixels(captureScreen(), 84, 1808, 85, 48, PASTE_MASK);
        if (!pasteItem && !menuVisible) log("截图未返回粘贴菜单，尝试已在 ADB 核对的备注菜单位置。");
        const clicked = pasteItem ? clickWidget(pasteItem) : click(126, 1830);
        if (clicked) {
            sleep(650);
            return true;
        }
        return false;
    } finally {
        if (previous != null) setClip(String(previous));
    }
}

function keyboardVisible() {
    // Android 无障碍窗口类型 2 表示输入法；只在确认打开时才调用 back()。
    const service = auto.service;
    const windows = service && service.getWindows();
    for (let i = 0; windows && i < windows.size(); i++) {
        if (windows.get(i).getType() === 2) return true;
    }
    return false;
}

function findButton(pattern, top, bottom, timeout) {
    const y1 = Math.round(device.height * top);
    const y2 = Math.round(device.height * bottom);
    return textMatches(pattern).boundsInside(0, y1, device.width, y2).findOne(timeout) ||
        descMatches(pattern).boundsInside(0, y1, device.width, y2).findOne(timeout);
}

function executeFieldCheckIn(shift, preview, screenFallback) {
    log("进入考勤页，等待定位加载完成（跳过“无法打卡”状态）...");
    sleep(4000); // 给足时间让“无法打卡”变成绿色“外勤下班/上班打卡”

    let startTime = new Date().getTime();
    let enteredDetailPage = false;
    let sawUnavailableStatus = false;
    // H5 可能把外勤、班次、日期和时钟暴露为一个节点，也可能分成多个节点。
    const punchPattern = new RegExp("^\\s*(?:外勤\\s*)?" + shift.label +
        "(?:\\s*(?:[0-9]{1,2}月[0-9]{1,2}日|[0-9]{1,2}:[0-9]{2})[\\s\\S]*)?\\s*$");

    // 第一步：点击考勤页中间绿色大圆圈
    while (new Date().getTime() - startTime < MAX_WAIT_TIME) {
        // 判断是否已经跳转到外勤详情页（出现了“我的位置”或“请填写备注”）
        if (isFieldDetail()) {
            log("成功进入外勤详情页！");
            enteredDetailPage = true;
            break;
        }

        // 如果还在“无法打卡”加载中，继续等待
        if (text("无法打卡").exists()) {
            sawUnavailableStatus = true;
            log("正在等待定位与蓝牙检测完成...");
            sleep(1500);
            continue;
        }

        // 查找绿色圆圈内的文字控件（注意：图片中“外勤”和“下班打卡”是上下分行的）
        const punchTextWidget = findButton(punchPattern, 0.3, 0.8, 750);
        if (punchTextWidget) {
            const fieldButton = /外勤/.test(String(punchTextWidget.text()) + String(punchTextWidget.desc()));
            const fieldPage = textContains("可外勤打卡").exists() ||
                findButton(/^\s*外勤\s*$/, 0.3, 0.8, 500);
            if (currentPackage() === "com.alibaba.android.rimet" && (fieldButton || fieldPage)) {
                if (!preview && scheduledCheckIn(new Date()) !== shift) {
                    toastLog("已离开配置的打卡时段。");
                    return;
                }
                clickWidget(punchTextWidget);
                sleep(2000);
            }
        } else if (screenFallback && currentPackage() === "com.alibaba.android.rimet" && isAttendancePage()) {
            const point = greenCircleCenter();
            if (point && (preview || scheduledCheckIn(new Date()) === shift)) {
                log("无障碍未提供按钮，已确认考勤页圆圈为绿色，点击圆心。");
                click(point.x, point.y);
                sleep(2000);
            }
        }
        sleep(1000);
    }

    if (!enteredDetailPage && !isFieldDetail()) {
        toastLog(sawUnavailableStatus
            ? "未进入外勤详情页。钉钉曾显示无法打卡，请查看页面提示。"
            : "未识别到可操作的外勤班次按钮。若按钮在屏幕上可见，钉钉可能未向无障碍服务暴露该控件。");
        return;
    }

    // 第二步：在外勤详情页填写备注“淮北工厂”并点击底部绿色提交按钮
    sleep(2000);

    let written = false;
    let usedVisualPaste = false;
    for (let attempt = 0; attempt < 2 && !written && isFieldDetail(); attempt++) {
        const placeholder = text("请填写备注").findOne(1200);
        if (placeholder) clickWidget(placeholder);
        const remarkInput = classNameMatches(/.*EditText$/).focused(true).findOne(1200) ||
            classNameMatches(/.*EditText$/).findOne(1200) || placeholder;
        written = !!(remarkInput && remarkInput.setText(REMARK_TEXT));
        sleep(350);
    }
    if (!written && screenFallback && REMARK_TEXT === "淮北工厂") {
        written = pasteVisualRemark();
        usedVisualPaste = written;
        if (written) log("已点击备注粘贴菜单，仍需验证备注内容和提交班次。");
    }
    if (!written) {
        toastLog("未能写入备注，已停止在外勤详情页。");
        return;
    }
    if (keyboardVisible()) {
        back();
        sleep(700);
    }
    if (usedVisualPaste && !matchesLightPixels(captureScreen(), 90, 1915, 185, 56, REMARK_MASK)) {
        toastLog("截图未能核对备注内容，已停止提交。");
        return;
    }

    const submitText = new RegExp("^\\s*(?:[0-9]{1,2}:[0-9]{2}(?::[0-9]{2})?\\s*)?外勤\\s*" + shift.label + "\\s*$");
    const submitBtn = findButton(submitText, 0.5, 1, 2000);
    if (!submitBtn && screenFallback && REMARK_TEXT === "淮北工厂" && detailHasGreenBar()) {
        const frame = captureScreen();
        const morning = shift.label === "上班打卡";
        const matchesShift = matchesLightPixels(frame, 592, 2094, 55, 63, morning ? ON_DUTY_MASK : OFF_DUTY_MASK);
        const matchesOther = matchesLightPixels(frame, 592, 2094, 55, 63, morning ? OFF_DUTY_MASK : ON_DUTY_MASK);
        const matchesRemark = matchesLightPixels(frame, 90, 1915, 185, 56, REMARK_MASK);
        log("截图校验 班次=" + matchesShift + " 另一班次=" + matchesOther + " 备注=" + matchesRemark);
        if (matchesShift && !matchesOther && matchesRemark) {
            if (preview) {
                toastLog("预演通过：已核对班次、备注和提交按钮。");
            } else if (scheduledCheckIn(new Date()) === shift && currentPackage() === "com.alibaba.android.rimet" &&
                isFieldDetail() && click(540, 2125)) {
                toastLog("已点击外勤提交按钮，请以钉钉考勤记录为准。");
            }
            return;
        }
    }
    if (!submitBtn || currentPackage() !== "com.alibaba.android.rimet" || !isFieldDetail()) {
        toastLog("备注已填写，但未识别到对应班次的外勤提交按钮。");
        return;
    }
    if (preview) {
        toastLog("预演通过：已填写备注并识别提交按钮，未提交。");
        return;
    }
    if (scheduledCheckIn(new Date()) !== shift) {
        toastLog("已离开配置的打卡时段，未提交。");
        return;
    }
    if (clickWidget(submitBtn)) {
        const confirm = textMatches(/^(确认打卡|继续打卡)$/).findOne(2500);
        if (confirm && textContains("早退").exists()) {
            if (!AUTO_CONFIRM_EARLY) {
                toastLog("检测到早退提示，需要手动确认。");
                return;
            }
            clickWidget(confirm);
        }
        toastLog("已点击外勤提交按钮，请以钉钉考勤记录为准。");
    } else {
        toastLog("提交按钮点击失败，请检查当前页面。");
    }
}

/**
 * 辅助函数：安全点击控件（优先使用坐标点击穿透H5容器）
 */
function clickWidget(widget) {
    if (!widget) return;
    let b = widget.bounds();
    if (b.centerX() > 0 && b.centerY() > 0) {
        return click(b.centerX(), b.centerY());
    } else if (widget.clickable()) {
        return widget.click();
    }
}

// ================= 主流程控制 =================
function main() {
    let consoleShown = false;
    let started = false;
    try {
        const now = new Date();
        const preview = TEST_SHIFT !== "";
        const shift = preview
            ? CHECK_IN_WINDOWS.filter(function (item) { return item.label === TEST_SHIFT; })[0]
            : scheduledCheckIn(now);
        if (!shift) {
            const message = preview ? "TEST_SHIFT 只接受上班打卡或下班打卡。"
                : "当前不在打卡时段。手动预演可配置 TEST_SHIFT。";
            log(message + " 手机时间：" + now.toLocaleString());
            toast(message);
            return;
        }
        if (!auto.service) {
            toastLog("AutoX.js 无法连接无障碍服务，请在系统设置中重新开启该服务。");
            return;
        }
        started = true;
        toastLog((preview ? "开始预演" : "开始执行") + shift.label);
        let unlocked = false;
        for (let attempt = 0; attempt < UNLOCK_ATTEMPTS && !unlocked; attempt++) {
            unlocked = wakeAndUnlockOnce();
        }
        if (!unlocked) {
            toastLog("手机已亮屏，但仍处于锁屏状态，未打开钉钉。");
            return;
        }
        if (SHOW_CONSOLE && typeof floaty.checkPermission === "function" && floaty.checkPermission()) {
            try {
                console.show();
                consoleShown = true;
            } catch (err) {
                log("无法打开日志浮窗：" + err);
            }
        }
        let screenFallback = false;
        if (ENABLE_SCREEN_FALLBACK) {
            screenFallback = requestScreenCapture(false);
            if (!screenFallback) log("屏幕捕获未获授权，继续尝试无障碍控件。");
        }
        for (let attempt = 0; attempt < NAVIGATION_ATTEMPTS; attempt++) {
            if (navigateToCheckIn() && waitForAttendancePage()) {
                executeFieldCheckIn(shift, preview, screenFallback);
                return;
            }
        }
        toastLog("未找到钉钉考勤入口。");
    } catch (err) {
        toastLog("脚本异常：" + err);
    } finally {
        if (consoleShown) console.hide();
        if (started) home();
    }
}

main();
