import assert from 'node:assert/strict';
import { createInitialState, featureGroups } from '../src/data.js';
import {
  buildBom,
  buildSku,
  calculateAvailability,
  consumeMaterials,
  generateValidSkuSamples,
  normalizeSelection,
  releaseMaterials,
  reserveMaterials,
  validateSelection
} from '../src/logic.js';

const state = createInitialState();

const validOptions = normalizeSelection('a100', ['can', 'standard-case', 'standard-power']);
assert.deepEqual(validOptions, ['can', 'standard-case', 'standard-power']);

const sku = buildSku('a100', validOptions);
assert.equal(sku.id, 'A100-CAN-STD-SP');

const bom = buildBom('a100', ['can', 'ip67-case', 'standard-power']);
assert.equal(bom.some((line) => line.materialId === 'hw-case-standard'), false);
assert.equal(bom.some((line) => line.materialId === 'hw-case-ip67'), true);

const conflict = validateSelection('a100', ['bluetooth', 'ip67-case', 'standard-power']);
assert.equal(conflict.ok, false);
assert.equal(conflict.issues.some((issue) => issue.type === 'conflict'), true);

const requires = normalizeSelection('a100', ['can', 'standard-case', 'high-power']);
assert.equal(requires.includes('ip67-case'), true);
assert.equal(requires.includes('standard-case'), false);
assert.equal(validateSelection('a100', requires).ok, true);

const availability = calculateAvailability(state.materials, 'a100', validOptions, 6);
assert.equal(availability.enoughForRequest, true);
assert.equal(availability.canBuild > 0, true);

const reserved = reserveMaterials(state.materials, 'a100', validOptions, 2);
assert.equal(reserved.ok, true);
const canModuleBefore = state.materials.find((item) => item.id === 'hw-can-module').reserved;
const canModuleAfterReserve = reserved.materials.find((item) => item.id === 'hw-can-module').reserved;
assert.equal(canModuleAfterReserve, canModuleBefore + 2);

const released = releaseMaterials(reserved.materials, 'a100', validOptions, 2);
const canModuleAfterRelease = released.find((item) => item.id === 'hw-can-module').reserved;
assert.equal(canModuleAfterRelease, canModuleBefore);

const consumed = consumeMaterials(reserved.materials, 'a100', validOptions, 2);
const canModuleAfterConsume = consumed.find((item) => item.id === 'hw-can-module');
assert.equal(canModuleAfterConsume.stock, 68);
assert.equal(canModuleAfterConsume.reserved, canModuleBefore);

assert.equal(featureGroups.length >= 4, true);
assert.equal(generateValidSkuSamples(10).length, 10);

console.log('Smoke tests passed');
