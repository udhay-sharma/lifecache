const fs = require('node:fs');
const path = require('node:path');
const { DecisionTreeClassifier } = require('ml-cart');
const cases = require('./transition-cases.json');

const features = (row) => [row[0], row[1] ?? -1, row[2]];
const classifier = new DecisionTreeClassifier({ maxDepth: 3, minNumSamples: 2 });
classifier.train(cases.training.map(features), cases.training.map((row) => row[3]));
const exported = {
  version: '1.0.0',
  featureOrder: cases.columns.slice(0, 3),
  unknownDistance: -1,
  trainingCount: cases.training.length,
  classifier: classifier.toJSON(),
};
const output = JSON.stringify(exported, null, 2) + '\n';
const target = path.join(__dirname, '../src/reconstruction/transition-model-v1.json');
if (process.argv.includes('--check')) {
  if (fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n') !== output) {
    throw new Error('Bundled transition model differs from the training output.');
  }
} else {
  fs.writeFileSync(target, output);
}

const predictions = classifier.predict(cases.heldOut.map(features));
const correct = predictions.filter((value, i) => value === cases.heldOut[i][3]).length;
console.log('Transition model ' + exported.version + ' | training cases ' + exported.trainingCount
  + ' | held-out labels matched ' + correct + '/' + predictions.length);
