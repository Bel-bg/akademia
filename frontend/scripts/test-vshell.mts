import assert from 'node:assert/strict';
import test from 'node:test';
import {
  encodeNanoSaveEvent,
  getEntry,
  initialState,
  isNanoSaveEvent,
  nanoTargetFromOutput,
  replayShellEvent,
  runLine,
  writeVirtualFile,
} from '../src/lib/vshell.ts';

test('nano opens and saves files in the virtual filesystem for bash to run', () => {
  let state = initialState();
  state = runLine(state, 'mkdir -p scripts').state;

  const opened = runLine(state, 'nano scripts/hello.sh');
  assert.equal(opened.error, false);
  assert.equal(nanoTargetFromOutput(opened.output), '/home/awa/scripts/hello.sh');

  const content = '#!/bin/bash\necho "Bonjour depuis nano"\n';
  const saved = writeVirtualFile(opened.state, '/home/awa/scripts/hello.sh', content);
  assert.equal(saved.error, false);
  assert.equal(getEntry(saved.state, '/home/awa/scripts/hello.sh')?.kind, 'file');

  const executed = runLine(saved.state, 'bash scripts/hello.sh');
  assert.equal(executed.error, false);
  assert.equal(executed.output, 'Bonjour depuis nano');
});

test('nano save events replay in order when a quest is resumed', () => {
  const content = '#!/bin/bash\necho "reprise ok"\n';
  const events = [
    'mkdir -p scripts',
    'nano scripts/reprise.sh',
    encodeNanoSaveEvent('/home/awa/scripts/reprise.sh', content),
    'chmod +x scripts/reprise.sh',
    './scripts/reprise.sh',
  ];
  assert.equal(isNanoSaveEvent(events[2]), true);
  const replayed = events.reduce((state, event) => replayShellEvent(state, event).state, initialState());

  const executed = runLine(replayed, './scripts/reprise.sh');
  assert.equal(executed.error, false);
  assert.equal(executed.output, 'reprise ok');
});

test('nano reports missing paths, directories, and missing filenames', () => {
  const state = initialState();
  assert.match(runLine(state, 'nano missing/file.sh').output, /dossier parent introuvable/);
  assert.match(runLine(state, 'nano .').output, /est un dossier/);
  assert.match(runLine(state, 'nano').output, /usage/);
});
