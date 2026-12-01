#!/usr/bin/env node
// LOCAL-001: visualização local com Modo Revisão, sem modificar os arquivos publicáveis.
import { createReadStream } from 'node:fs';
import { readFile, realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pathArg = process.argv[2];
const project = process.argv[3];
const port = Number(process.env.PORT || '4174');
const host = '127.0.0.1';

if (!pathArg || !project || !/^[A-Za-z0-9][A-Za-z0-9_-]{1,89}$/.test(project) || !Number.isInteger(port) || port < 1024 || port > 65535) {
  console.error('Uso: node review/local/serve-review.mjs <pasta-publicavel> ID_PROJETO');
  console.error('Porta opcional via $env:PORT = "4175" no PowerShell. Padrão: 4174.');
  process.exit(2);
}

let siteRoot;
try {
  siteRoot = await realpath(resolve(pathArg));
  if (!(await stat(siteRoot)).isDirectory()) throw new Error('Não é diretório');
  if (!(await stat(join(siteRoot, 'index.html'))).isFile()) throw new Error('index.html ausente');
} catch (error) {
  console.error('Pasta do site inválida: ' + error.message);
  process.exit(2);
}

const moduleRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'module');
for (const name of ['modo-revisao.css', 'modo-revisao.js']) {
  try {
    if (!(await stat(join(moduleRoot, name))).isFile()) throw new Error('não é arquivo');
  } catch {
    console.error('Modo Revisão não encontrado: ' + join(moduleRoot, name));
    process.exit(2);
  }
}

const contentTypes = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
  '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8'
};
const escapeAttribute = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
// O preview serve apenas conteúdo publicável; nunca exponha .env, .git ou
// outros segmentos ocultos, inclusive por caminhos que resolvam via symlink.
const hasHiddenSegment = value => value.split(/[\\/]/).some(segment => segment.startsWith('.'));
const reviewTags = `\n<link rel="stylesheet" href="/_review/modo-revisao.css">\n<script defer src="/_review/modo-revisao.js" data-project="${escapeAttribute(project)}" data-revision="local-dev"></script>\n`;
const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff' };

const server = createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { ...headers, Allow: 'GET, HEAD' }).end();
    return;
  }
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, `http://${host}:${port}`).pathname); }
  catch { res.writeHead(400, headers).end('Endereço inválido'); return; }

  let file;
  if (pathname === '/_review/modo-revisao.js' || pathname === '/_review/modo-revisao.css') {
    file = join(moduleRoot, pathname.slice('/_review/'.length));
  } else {
    const relativePath = pathname === '/' ? '/index.html' : pathname;
    if (hasHiddenSegment(relativePath)) {
      res.writeHead(403, headers).end('Acesso negado');
      return;
    }
    const candidate = resolve(siteRoot, '.' + relativePath);
    if (!candidate.startsWith(siteRoot + sep)) {
      res.writeHead(403, headers).end('Acesso negado');
      return;
    }
    try {
      file = await realpath(candidate);
      if (!file.startsWith(siteRoot + sep)) {
        res.writeHead(403, headers).end('Acesso negado');
        return;
      }
      if (hasHiddenSegment(file.slice(siteRoot.length + 1))) {
        res.writeHead(403, headers).end('Acesso negado');
        return;
      }
    } catch {
      res.writeHead(404, headers).end('Não encontrado');
      return;
    }
  }

  try {
    if (!(await stat(file)).isFile()) throw new Error('Não é arquivo');
    const type = contentTypes[extname(file).toLowerCase()] || 'application/octet-stream';
    if (type.startsWith('text/html')) {
      const html = await readFile(file, 'utf8');
      if (!/<\/head\s*>/i.test(html)) {
        res.writeHead(422, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' }).end('HTML sem </head>');
        return;
      }
      const output = html.replace(/<\/head\s*>/i, match => reviewTags + match);
      res.writeHead(200, { ...headers, 'Content-Type': type });
      res.end(req.method === 'HEAD' ? undefined : output);
    } else {
      res.writeHead(200, { ...headers, 'Content-Type': type });
      if (req.method === 'HEAD') res.end();
      else createReadStream(file).pipe(res);
    }
  } catch {
    res.writeHead(404, headers).end('Não encontrado');
  }
});

server.on('error', error => {
  console.error(error.code === 'EADDRINUSE'
    ? `Porta ${port} já está ocupada. Use $env:PORT = "4175" antes de iniciar.`
    : 'Falha ao iniciar o preview local: ' + error.message);
  process.exitCode = 1;
});
server.listen(port, host, () => {
  console.log(`Preview local com Modo Revisão: http://${host}:${port}/`);
  console.log(`Site: ${siteRoot}`);
  console.log(`Projeto: ${project} | revisão: local-dev`);
  console.log('Arquivos de origem não são modificados. Ctrl+C encerra o servidor.');
});
