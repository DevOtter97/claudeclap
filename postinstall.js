#!/usr/bin/env node
const figlet = require('figlet');
const { version } = require('./package.json');

const GREEN  = '\x1b[32m';
const DGREEN = '\x1b[2;32m';
const RESET  = '\x1b[0m';
const BOLD   = '\x1b[1m';

const banner = figlet.textSync('CLAUDECLAP', { font: 'Small' });

console.log('');
banner.split('\n').forEach(l => console.log(DGREEN + l + RESET));
console.log('');
console.log(GREEN + BOLD + '  El inicio de sesión definitivo para developers.' + RESET);
console.log(DGREEN + `  v${version}` + RESET);
console.log('');
console.log('  Ejecuta: ' + BOLD + 'claudeclap' + RESET + ' para abrir la app.');
console.log('');
