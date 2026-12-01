import { expect, it } from 'vitest';
import { routeStations, trackPath } from '../src/lib/routeStations.js';
import fixture from './fixtures/report.json';

it.each([false, true])('draws every reported connection in direction at distinct station positions (vertical %s)', vertical => {
  const graph = fixture.knowledgeGraph;
  const { stations, edges, width, height } = routeStations(graph, vertical);
  expect(stations).toHaveLength(graph.nodes.length);
  expect(new Set(stations.map(n => [n.x, n.y].join(','))).size).toBe(stations.length);
  expect(edges.map(e => [e.start.id, e.end.id])).toEqual(graph.edges.map(e => [e.from, e.to]));
  expect(edges.every(e => !trackPath(e, vertical, width, height).includes('NaN'))).toBe(true);
  expect(stations.every(n => n.x > 0 && n.x < width && n.y > 0 && n.y < height)).toBe(true);
});

it('retains isolated stations and cycles without inventing links', () => {
  const nodes = ['a', 'b', 'c'].map(id => ({ id, label: id, type: 'bridge' }));
  const graph = { nodes, edges: [{ from: 'a', to: 'b' }, { from: 'b', to: 'a' }] };
  expect(routeStations(graph).stations).toHaveLength(3);
  expect(routeStations(graph).edges).toHaveLength(2);
  expect(routeStations(null).stations).toEqual([]);
});
