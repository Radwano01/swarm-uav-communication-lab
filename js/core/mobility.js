/* Random-waypoint mobility for a workspace: UAVs drift towards random targets. */
(function () {
  'use strict';
  var Lab = window.Lab;
  Lab.Mobility = function (ws) {
    var timer = null, targets = {};
    var sim = ws.sim;
    function step() {
      var speed = sim.world.w / 700;
      sim.uavs().forEach(function (n) {
        if (!n.enabled || (ws.view.drag && ws.view.drag.id === n.id)) return;
        var t = targets[n.id];
        if (!t || Math.hypot(t.x - n.x, t.y - n.y) < speed * 2) {
          t = targets[n.id] = { x: sim.world.w * (0.08 + Math.random() * 0.84), y: sim.world.h * (0.1 + Math.random() * 0.8) };
        }
        var d = Math.hypot(t.x - n.x, t.y - n.y);
        n.x += (t.x - n.x) / d * speed;
        n.y += (t.y - n.y) / d * speed;
      });
      sim.emit('change');
    }
    return {
      running: function () { return !!timer; },
      start: function () { if (!timer) { timer = setInterval(step, 40); ws.timers.push(timer); } },
      stop: function () { clearInterval(timer); timer = null; targets = {}; }
    };
  };
})();
