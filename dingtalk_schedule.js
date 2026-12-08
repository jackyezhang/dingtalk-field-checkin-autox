// AutoX.js v6.6.8：工作日 08:20 生成当天的随机打卡任务。
const ROOT = "/storage/emulated/0/脚本/";
const PLANNER = ROOT + "dingtalk_schedule.js";
const CHECK_IN = ROOT + "dingtalk_checkin.js";
const WORKDAYS = 62;
const LEGACY_MINUTES = [516, 535, 1081, 1083, 1103];

function sampleWeek(random) {
    const minutes = [];
    for (let i = 0; i < 30; i++) minutes.push(i);
    const result = [];
    for (let i = 0; i < 5; i++) {
        result.push(minutes.splice(Math.floor(random() * minutes.length), 1)[0]);
    }
    return result;
}

function main() {
    const timing = Packages.org.autojs.autojs.timing;
    const manager = timing.TimedTaskManager.INSTANCE;
    const Task = timing.TimedTask;
    const Config = Packages.com.stardust.autojs.execution.ExecutionConfig;
    const LocalTime = Packages.org.joda.time.LocalTime;
    const LocalDateTime = Packages.org.joda.time.LocalDateTime;
    const storage = storages.create("dingtalk_workweek_schedule");
    if (!files.exists(PLANNER) || !files.exists(CHECK_IN)) throw new Error("缺少排程或打卡脚本");

    function exists(path, flag, millis) {
        const tasks = manager.getAllTasksAsList();
        for (var i = 0; i < tasks.size(); i++) {
            var task = tasks.get(i);
            if (String(task.getScriptPath()) === path && Number(task.getTimeFlag()) === flag &&
                Number(task.getMillis()) === millis) return true;
        }
        return false;
    }

    function ensure(path, flag, millis, create) {
        if (exists(path, flag, millis)) return;
        manager.addTask(create());
        for (let i = 0; i < 15; i++) {
            sleep(200);
            if (exists(path, flag, millis)) return;
        }
        throw new Error("在 AutoX.js 任务数据库中未回读到新任务：" + path + " " + millis);
    }

    ensure(PLANNER, WORKDAYS, 500 * 60000, function () {
        return Task.weeklyTask(new LocalTime(8, 20), WORKDAYS, PLANNER, new Config());
    });
    const date = LocalDateTime.now().toLocalDate();
    const weekday = date.getDayOfWeek();
    const monday = String(date.minusDays(weekday - 1));
    let plan = storage.get("week", null);
    if (!plan || plan.monday !== monday) {
        plan = { monday: monday, morning: sampleWeek(Math.random), evening: sampleWeek(Math.random) };
        storage.put("week", plan);
    }
    if (weekday <= 5) {
        const index = weekday - 1;
        [new LocalTime(8, 30 + plan.morning[index]), new LocalTime(18, plan.evening[index])].forEach(function (time) {
            const target = date.toLocalDateTime(time);
            if (!target.isAfter(LocalDateTime.now())) {
                log("时刻已过，跳过：" + target);
                return;
            }
            ensure(CHECK_IN, 0, Number(target.toDateTime().getMillis()), function () {
                return Task.disposableTask(target, CHECK_IN, new Config());
            });
            log("已核对一次性任务：" + target);
        });
    }
    // 新任务回读成功后，再移除同一脚本的已知旧时段循环任务。
    const tasks = manager.getAllTasksAsList();
    let keptPlanner = false;
    for (var i = 0; i < tasks.size(); i++) {
        var task = tasks.get(i);
        var path = String(task.getScriptPath());
        if (path === CHECK_IN && Number(task.getTimeFlag()) !== 0 &&
            LEGACY_MINUTES.indexOf(Number(task.getMillis()) / 60000) !== -1) manager.removeTask(task);
        if (path === PLANNER && Number(task.getTimeFlag()) === WORKDAYS &&
            Number(task.getMillis()) === 500 * 60000) {
            if (keptPlanner) manager.removeTask(task);
            keptPlanner = true;
        }
    }
    log("本周计划（相对各班次起始时间的分钟数）：" + JSON.stringify(plan));
}

main();
