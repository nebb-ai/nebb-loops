import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const packText = await readFile(new URL('../pack/nebb-official-pack.json', import.meta.url), 'utf8');
const pack = JSON.parse(packText);
const schema = JSON.parse(await readFile(new URL('../schemas/official-pack.schema.json', import.meta.url), 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: true });
addFormats(ajv);
const validate = ajv.compile(schema);
if (!validate(pack)) throw new Error(`schema validation failed:\n${ajv.errorsText(validate.errors, { separator: '\n' })}`);

const unique = (values, label) => {
  if (new Set(values).size !== values.length) throw new Error(`${label} values must be unique`);
};
unique(pack.agents.map((agent) => agent.agentKey), 'agentKey');
unique(pack.loops.map((loop) => loop.loopKey), 'loopKey');
unique([
  ...pack.agents.map((agent) => agent.agentKey),
  ...pack.loops.map((loop) => loop.loopKey),
], 'Official resource key');
if (pack.loops.filter((loop) => loop.loopKey === pack.defaultLoopKey).length !== 1) {
  throw new Error('defaultLoopKey must identify exactly one Loop');
}
const agentKeys = new Set(pack.agents.map((agent) => agent.agentKey));
for (const loop of pack.loops) {
  for (const key of loop.agentKeys) if (!agentKeys.has(key)) throw new Error(`${loop.loopKey} references unknown Agent ${key}`);
}

const prohibitedKey = /(credential|secret|token|password|providerProfileId|providerBindingId|agentId|taskTemplateId|localPath|workspacePath)/i;
const prohibitedValue = /(?:^|[\s"'])(?:file:\/\/|[A-Za-z]:\\|\/(?:Users|home|private|tmp)\/)/;
const inspect = (value, path = '$') => {
  if (Array.isArray(value)) return value.forEach((entry, index) => inspect(entry, `${path}[${index}]`));
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (prohibitedKey.test(key)) throw new Error(`prohibited local or credential field at ${path}.${key}`);
      inspect(child, `${path}.${key}`);
    }
  } else if (typeof value === 'string' && prohibitedValue.test(value)) {
    throw new Error(`prohibited local path at ${path}`);
  }
};
inspect(pack);

let previous;
try {
  const baseRef = process.env.GITHUB_BASE_REF ? `origin/${process.env.GITHUB_BASE_REF}` : 'HEAD^';
  previous = JSON.parse(execFileSync('git', ['show', `${baseRef}:pack/nebb-official-pack.json`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
} catch {
  previous = undefined;
}
if (previous && packText !== `${JSON.stringify(previous, null, 2)}\n`) {
  if (pack.releaseSequence !== previous.releaseSequence + 1) throw new Error('releaseSequence must increase by exactly one for every Pack change');
  const semver = (value) => value.split('.').map(Number);
  const compare = (left, right) => {
    for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
      const difference = (left[index] ?? 0) - (right[index] ?? 0);
      if (difference !== 0) return difference;
    }
    return 0;
  };
  const priorSemver = semver(previous.releaseVersion);
  const expectedSemver = [priorSemver[0], priorSemver[1], priorSemver[2] + 1];
  if (compare(semver(pack.releaseVersion), expectedSemver) !== 0) throw new Error('releaseVersion must increase by exactly one patch version');
  const priorVersions = new Map([
    ...previous.agents.map((item) => [`agent:${item.agentKey}`, item]),
    ...previous.loops.map((item) => [`loop:${item.loopKey}`, item]),
  ]);
  for (const [kind, items, keyName] of [['agent', pack.agents, 'agentKey'], ['loop', pack.loops, 'loopKey']]) {
    for (const item of items) {
      const prior = priorVersions.get(`${kind}:${item[keyName]}`);
      if (!prior && item.contentVersion !== 1) throw new Error(`new ${kind} ${item[keyName]} contentVersion must be 1`);
      if (prior) {
        const { contentVersion: currentVersion, ...currentContent } = item;
        const { contentVersion: priorVersion, ...priorContent } = prior;
        const contentChanged = JSON.stringify(currentContent) !== JSON.stringify(priorContent);
        if (contentChanged && currentVersion !== priorVersion + 1) {
          throw new Error(`${kind} ${item[keyName]} contentVersion must increase by exactly one when content changes`);
        }
        if (!contentChanged && currentVersion !== priorVersion) {
          throw new Error(`${kind} ${item[keyName]} contentVersion must not change when content is unchanged`);
        }
      }
    }
  }
}

console.log(`validated ${pack.packageId} ${pack.releaseVersion} sequence ${pack.releaseSequence}`);
