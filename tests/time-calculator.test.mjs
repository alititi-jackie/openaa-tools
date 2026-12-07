import test from 'node:test';
import assert from 'node:assert/strict';
import {smart,format,elapsed} from '../src/features/time-calculator.js';
test('conversion and arithmetic',()=>{assert.equal(format(70*60),'1 小时 10 分钟');assert.equal(smart('1小时20分 + 8小时50分'),36600);assert.equal(smart('1h20m'),4800);assert.equal(smart('8小时×5'),144000);assert.equal(smart('40小时÷5'),28800);assert.equal(smart('2小时-30分钟'),5400);assert.throws(()=>smart('1h/0'));assert.throws(()=>smart('1h+2'));});
test('overnight and breaks',()=>{assert.equal(elapsed(1200,360,30,false),34200);assert.equal(elapsed(480,480,0,true),86400);assert.throws(()=>elapsed(480,490,20,false));});
