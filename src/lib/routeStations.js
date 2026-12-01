/** Assign each station a stable lane, starting from the skills the learner holds. */
export function routeStations(graph, vertical = false) {
  const nodes = graph?.nodes ?? [];
  const byId = new Map(nodes.map(n => [n.id, n]));
  const edges = (graph?.edges ?? []).filter(e => byId.has(e.from) && byId.has(e.to));
  const adjacent = new Map(nodes.map(n => [n.id, []]));
  for (const e of edges) {
    adjacent.get(e.from).push(e.to);
    adjacent.get(e.to).push(e.from);
  }
  const incoming = new Set(edges.map(e => e.to));
  const starts = nodes.filter(n => n.type === 'current');
  const queue = (starts.length ? starts : nodes.filter(n => !incoming.has(n.id) && n.type !== 'target')).map(n => n.id);
  const distance = new Map(queue.map(id => [id, 0]));
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i];
    for (const other of adjacent.get(id)) {
      if (distance.has(other) || byId.get(other).type === 'target') continue;
      distance.set(other, distance.get(id) + 1);
      queue.push(other);
    }
  }
  const groups = new Map();
  for (const n of nodes) {
    const rank = n.type === 'target' ? Infinity : distance.get(n.id) ?? 1;
    if (!groups.has(rank)) groups.set(rank, []);
    groups.get(rank).push(n);
  }
  const layers = [...groups].sort(([a], [b]) => a - b).map(([, group]) => group);
  const breadth = Math.max(2, ...layers.map(group => group.length));
  const width = vertical ? breadth * 154 : Math.max(2, layers.length) * 188;
  const height = vertical ? Math.max(1, layers.length) * 104 : Math.max(260, breadth * 88);
  const stations = layers.flatMap((group, layer) => group.map((node, row) => {
    const along = (layer + 0.5) / layers.length;
    const across = 0.5 + (row - (group.length - 1) / 2) / breadth;
    return { ...node, x: width * (vertical ? across : along), y: height * (vertical ? along : across) };
  }));
  const positions = new Map(stations.map(node => [node.id, node]));
  return { width, height, stations, edges: edges.map(e => ({ ...e, start: positions.get(e.from), end: positions.get(e.to) })) };
}

// Stop at each station's border so the arrow remains visible.
export function trackPath({ start, end }, vertical, width, height) {
  // Express links bypass intermediate layers on the outer rail.
  if (vertical && Math.abs(end.y - start.y) > 105) {
    const side = start.x < width / 2 ? -1 : 1;
    const rail = side < 0 ? 3 : width - 3;
    const bend = Math.sign(end.y - start.y) * 6;
    return `M ${start.x + side * 66} ${start.y} H ${rail - side * 6} Q ${rail} ${start.y} ${rail} ${start.y + bend} V ${end.y - bend} Q ${rail} ${end.y} ${rail - side * 6} ${end.y} H ${end.x + side * 69}`;
  }
  if (!vertical && Math.abs(end.x - start.x) > 189) {
    const side = start.y < height / 2 ? -1 : 1;
    const rail = side < 0 ? 10 : height - 10;
    const bend = Math.sign(end.x - start.x) * 8;
    return `M ${start.x} ${start.y + side * 23} V ${rail - side * 8} Q ${start.x} ${rail} ${start.x + bend} ${rail} H ${end.x - bend} Q ${end.x} ${rail} ${end.x} ${rail - side * 8} V ${end.y + side * 26}`;
  }
  const sideways = vertical ? start.y === end.y : start.x !== end.x;
  if (sideways) {
    const sign = Math.sign(end.x - start.x);
    const x1 = start.x + sign * 66, x2 = end.x - sign * 69;
    const mid = (x1 + x2) / 2;
    return `M ${x1} ${start.y} C ${mid} ${start.y}, ${mid} ${end.y}, ${x2} ${end.y}`;
  }
  const sign = Math.sign(end.y - start.y);
  const y1 = start.y + sign * 23, y2 = end.y - sign * 26;
  const mid = (y1 + y2) / 2;
  return `M ${start.x} ${y1} C ${start.x} ${mid}, ${end.x} ${mid}, ${end.x} ${y2}`;
}
