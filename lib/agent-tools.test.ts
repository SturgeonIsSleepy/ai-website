import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateMathExpression,
  executeAgentTool,
  matchCuratedArtwork,
} from './agent-tools';
import { runPreviewAgentTurn } from './preview-engine';

test('evaluateMathExpression handles operator precedence, parentheses, and exponents', () => {
  assert.equal(evaluateMathExpression('2 + 3 * 4'), 14);
  assert.equal(evaluateMathExpression('(2 + 3) * 4'), 20);
  assert.equal(evaluateMathExpression('2 ^ 3 ^ 2'), 512);
  assert.equal(evaluateMathExpression('-5 + 12 / 3'), -1);
  assert.equal(evaluateMathExpression('sqrt(144) + pow(2, 5)'), 44);
});

test('evaluateMathExpression accurately computes compound interest', () => {
  const result = evaluateMathExpression('250000 * (1 + 0.068)^12');
  const expected = 250000 * Math.pow(1.068, 12);
  assert.ok(Math.abs(result - expected) < 1e-6, `Expected ${expected}, got ${result}`);
});

test('evaluateMathExpression rejects invalid syntax and division by zero', () => {
  assert.throws(() => evaluateMathExpression('10 / 0'), /除数不能为零/);
  assert.throws(() => evaluateMathExpression('2 + (3 * 4'), /缺少右括号/);
  assert.throws(() => evaluateMathExpression(''), /不能为空/);
});

test('executeAgentTool returns structured weather, time, and artwork outputs', () => {
  const weather = executeAgentTool('get_weather', { city: '北京' });
  assert.equal(weather.result.city, '北京');
  assert.equal(typeof weather.result.temperatureC, 'number');

  const time = executeAgentTool('get_world_time', { location: '东京' });
  assert.equal(time.result.timeZone, 'Asia/Tokyo');
  assert.equal(typeof time.result.localTime, 'string');

  const image = executeAgentTool('generate_image', {
    prompt: '雨夜江南水乡玻璃廊桥建筑摄影',
    aspectRatio: '16:9',
  });
  assert.ok(image.generatedImage);
  assert.equal(image.generatedImage?.imageUrl, '/images/cyber-jiangnan.jpg');
});

test('matchCuratedArtwork matches ink magpie prompt to botanical ink artwork', () => {
  const art = matchCuratedArtwork('一只栖息在冬梅枝头的水墨喜鹊国画', '水墨概念', '3:4');
  assert.equal(art.imageUrl, '/images/ink-botanical.jpg');
  assert.equal(art.aspectRatio, '3:4');
});

test('runPreviewAgentTurn chains multiple tools and respects disabled tools', () => {
  const full = runPreviewAgentTurn(
    '查询北京和东京今天的天气，并计算两地温差以及当前两地时间',
    ['get_weather', 'calculate_expression', 'get_world_time']
  );
  assert.ok(full.toolCalls.some((c) => c.toolId === 'get_weather'));
  assert.ok(full.toolCalls.some((c) => c.toolId === 'calculate_expression'));
  assert.ok(full.toolCalls.some((c) => c.toolId === 'get_world_time'));
  assert.match(full.content, /温差结论/);

  // Disabling image generation tool prevents calling it
  const blocked = runPreviewAgentTurn('帮我画一张江南水乡', ['get_weather']);
  assert.equal(blocked.images.length, 0);
  assert.equal(blocked.toolCalls.length, 0);
  assert.match(blocked.content, /已关闭/);
});
