#!/usr/bin/env node
const { spawn } = require('child_process');
const path = require('path');
const figlet = require('figlet');
const { version } = require('./package.json');

const GREEN  = '\x1b[32m';
const DGREEN = '\x1b[2;32m';
const RESET  = '\x1b[0m';
const BOLD   = '\x1b[1m';

function printBanner() {
  const banner = figlet.textSync('CLAUDECLAP', { font: 'Small' });
  console.log('');
  banner.split('\n').forEach(l => console.log(DGREEN + l + RESET));
  console.log('');
  console.log(GREEN + BOLD + '  El inicio de sesión definitivo para developers.' + RESET);
  console.log(DGREEN + `  v${version}` + RESET);
  console.log('');
}

const command = process.argv[2];

if (!command || command === 'start' || command === 's') {
  printBanner();

  const electronPath = require('electron');
  const appPath = path.join(__dirname, 'main.js');

  const child = spawn(String(electronPath), [appPath], {
    detached: true,
    stdio: 'ignore',
  });
  child.unref();
  console.log('  Abriendo ClaudeClap...\n');
} else {
  console.log(`Comando desconocido: ${command}`);
  console.log('Uso: claudeclap | claudeclap start | claudeclap s');
}
