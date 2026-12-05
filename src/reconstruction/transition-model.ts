import type { TransitionFeatures, TransitionMethod } from './inference';
const loadStart = performance.now();
// Keep the bundled JSON load inside the measured interval.
const model: typeof import('./transition-model-v1.json') = require('./transition-model-v1.json');
export const modelLoadMs = performance.now() - loadStart;

type TreeNode = {
  splitColumn?: number;
  splitValue?: number;
  left?: TreeNode;
  right?: TreeNode;
  distribution?: number[][];
};

function classify(features: TransitionFeatures) {
  const row = [features.elapsedMinutes, features.distanceMeters ?? model.unknownDistance, features.placeMatches];
  let node: TreeNode = model.classifier.root;
  while (node.left && node.right) {
    if (node.splitColumn === undefined || node.splitValue === undefined) return false;
    node = row[node.splitColumn] < node.splitValue ? node.left : node.right;
  }

  const votes = node.distribution?.[0];
  return !!votes && (votes[1] ?? 0) > (votes[0] ?? 0);
}

export const trainedTransition: TransitionMethod = Object.assign(classify, { modelVersion: model.version });
