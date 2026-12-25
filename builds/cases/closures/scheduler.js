export function schedule(tasks, now) {
  let executed = 0;
  let delayed = 0;
  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i];
    const isDue = () => task.at <= now;
    const priority = function priority(weight) {
      return task.level * weight;
    };
    function execute() {
      executed += priority(2);
    }
    const postpone = () => {
      delayed += priority(1);
    };
    if (isDue()) execute();
    else postpone();
  }
  return executed * 10000 + delayed;
}
