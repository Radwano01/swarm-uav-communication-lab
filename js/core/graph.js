/* Network graph logic: pure functions over an adjacency map (id -> Set of ids). */
(function () {
  'use strict';
  var Lab = window.Lab;

  Lab.graph = {
    /** Build adjacency from node ids and an array of [a, b] edges. */
    adjacency: function (ids, edges) {
      var adj = new Map();
      ids.forEach(function (id) { adj.set(id, new Set()); });
      edges.forEach(function (e) {
        if (!adj.has(e[0]) || !adj.has(e[1])) return;
        adj.get(e[0]).add(e[1]);
        adj.get(e[1]).add(e[0]);
      });
      return adj;
    },

    /** Breadth-first search. Returns {dist: Map, prev: Map}. */
    bfs: function (adj, src) {
      var dist = new Map(), prev = new Map(), q = [src];
      if (!adj.has(src)) return { dist: dist, prev: prev };
      dist.set(src, 0);
      while (q.length) {
        var u = q.shift();
        // sort neighbours so results are deterministic (stable, explainable routes)
        Array.from(adj.get(u)).sort(Lab.graph.idCompare).forEach(function (v) {
          if (!dist.has(v)) { dist.set(v, dist.get(u) + 1); prev.set(v, u); q.push(v); }
        });
      }
      return { dist: dist, prev: prev };
    },

    /** Shortest path by hop count, or null when no path exists. */
    shortestPath: function (adj, src, dst) {
      if (src === dst) return [src];
      var r = Lab.graph.bfs(adj, src);
      if (!r.dist.has(dst)) return null;
      var path = [dst];
      while (path[0] !== src) path.unshift(r.prev.get(path[0]));
      return path;
    },

    /** Connected components as arrays of ids. */
    components: function (adj) {
      var seen = new Set(), out = [];
      adj.forEach(function (_, id) {
        if (seen.has(id)) return;
        var comp = Array.from(Lab.graph.bfs(adj, id).dist.keys());
        comp.forEach(function (c) { seen.add(c); });
        out.push(comp);
      });
      return out;
    },

    /** Nodes exactly / at most k hops away. */
    withinHops: function (adj, src, k) {
      var d = Lab.graph.bfs(adj, src).dist, out = [];
      d.forEach(function (h, id) { if (h <= k) out.push(id); });
      return out;
    },

    /** Natural ordering: GCS first, then UAV1, UAV2, ... */
    idCompare: function (a, b) {
      var na = a === 'GCS' ? -1 : parseInt(String(a).replace(/\D/g, ''), 10) || 0;
      var nb = b === 'GCS' ? -1 : parseInt(String(b).replace(/\D/g, ''), 10) || 0;
      return na - nb;
    }
  };
})();
