import http from 'node:http';
import { mkdir, readFile, readdir, rename, stat, writeFile } from 'node:fs/promises';
import { extname, join, relative, resolve, sep } from 'node:path';
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const studioDir = fileURLToPath(new URL('.', import.meta.url));
const projectRoot = resolve(studioDir, '../..');
const contentRoot = join(projectRoot, 'src/content/blog');
const dataRoot = join(projectRoot, 'src/data');
const publicRoot = join(projectRoot, 'public');
const runtimeRoot = join(projectRoot, '.blog-studio');
const trashRoot = join(runtimeRoot, 'trash');
const host = '127.0.0.1';
const port = Number(process.env.BLOG_STUDIO_PORT || 4173);
const token = randomBytes(24).toString('hex');
const maxBody = 14 * 1024 * 1024;
let previewProcess = null;

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, {
    'content-type': type,
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'content-security-policy': "default-src 'self'; img-src 'self' data: http://127.0.0.1:4321; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' http://127.0.0.1:4321; frame-src http://127.0.0.1:4321",
  });
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
}

function fail(res, status, message, details) {
  send(res, status, { ok: false, error: message, details });
}

async function jsonBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBody) throw new Error('请求内容过大（最大 14 MB）');
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function isSafeSlug(value) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value || '');
}

function assertInside(base, target) {
  const resolvedBase = resolve(base) + sep;
  const resolvedTarget = resolve(target);
  if (!(`${resolvedTarget}${sep}`).startsWith(resolvedBase)) throw new Error('路径不安全');
  return resolvedTarget;
}

function parseScalar(raw) {
  const value = raw.trim();
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (/^-?\d+(?:\.\d+)?$/.test(value)) return Number(value);
  if (value.startsWith('[') && value.endsWith(']')) {
    const inner = value.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(',').map((part) => part.trim().replace(/^['"]|['"]$/g, ''));
  }
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    try { return value.startsWith('"') ? JSON.parse(value) : value.slice(1, -1).replace(/''/g, "'"); }
    catch { return value.slice(1, -1); }
  }
  return value;
}

function parsePost(source, file, lang, slug) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) throw new Error(`${file} 缺少有效的 frontmatter`);
  const data = {};
  let section = null;
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    const nested = line.match(/^\s{2}([\w-]+):\s*(.*)$/);
    if (nested && section) {
      data[section][nested[1]] = parseScalar(nested[2]);
      continue;
    }
    const top = line.match(/^([\w-]+):\s*(.*)$/);
    if (!top) continue;
    if (!top[2]) {
      section = top[1];
      data[section] = {};
    } else {
      section = null;
      data[top[1]] = parseScalar(top[2]);
    }
  }
  return {
    id: `${lang}/${slug}`,
    file,
    slug,
    lang,
    title: String(data.title || ''),
    description: String(data.description || ''),
    pubDate: String(data.pubDate || ''),
    tags: Array.isArray(data.tags) ? data.tags : [],
    draft: Boolean(data.draft),
    collection: data.collection || null,
    body: match[2].replace(/\s+$/, ''),
  };
}

function yamlString(value) {
  return JSON.stringify(String(value ?? ''));
}

function serializePost(post) {
  const lines = [
    '---',
    `title: ${yamlString(post.title)}`,
  ];
  if (post.description?.trim()) lines.push(`description: ${yamlString(post.description.trim())}`);
  lines.push(`pubDate: ${post.pubDate}`, `lang: ${post.lang}`);
  if (post.tags?.length) lines.push(`tags: [${post.tags.map(yamlString).join(', ')}]`);
  if (post.draft) lines.push('draft: true');
  if (post.collection?.slug) {
    lines.push('collection:');
    lines.push(`  name: ${yamlString(post.collection.name)}`);
    lines.push(`  slug: ${post.collection.slug}`);
    if (post.collection.order) lines.push(`  order: ${Number(post.collection.order)}`);
  }
  return `${lines.join('\n')}\n---\n\n${String(post.body || '').trim()}\n`;
}

async function listPosts() {
  const posts = [];
  for (const lang of ['zh', 'en']) {
    const dir = join(contentRoot, lang);
    await mkdir(dir, { recursive: true });
    for (const name of (await readdir(dir)).filter((item) => item.endsWith('.md')).sort()) {
      const full = join(dir, name);
      posts.push(parsePost(await readFile(full, 'utf8'), relative(projectRoot, full), lang, name.slice(0, -3)));
    }
  }
  return posts.sort((a, b) => b.pubDate.localeCompare(a.pubDate) || a.title.localeCompare(b.title));
}

function collectionsFrom(posts) {
  const map = new Map();
  for (const post of posts) {
    if (!post.collection?.slug) continue;
    const key = `${post.lang}/${post.collection.slug}`;
    if (!map.has(key)) map.set(key, { lang: post.lang, slug: post.collection.slug, name: post.collection.name, posts: [] });
    map.get(key).posts.push({ id: post.id, title: post.title, order: Number(post.collection.order || 999) });
  }
  return [...map.values()].map((item) => ({ ...item, posts: item.posts.sort((a, b) => a.order - b.order) }));
}

async function readJson(name) {
  return JSON.parse(await readFile(join(dataRoot, name), 'utf8'));
}

async function writeJson(name, value) {
  await writeFile(join(dataRoot, name), `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function validateLocalized(value, label) {
  if (!value || typeof value.zh !== 'string' || typeof value.en !== 'string') throw new Error(`${label} 必须包含中英文内容`);
}

function validateProfile(value) {
  if (!value || typeof value !== 'object') throw new Error('个人资料格式不正确');
  if (!String(value.name || '').trim() || !String(value.nameEn || '').trim()) throw new Error('中英文姓名不能为空');
  for (const key of ['role', 'tagline', 'about', 'location']) validateLocalized(value[key], key);
  if (!Array.isArray(value.socials) || !Array.isArray(value.projects) || !Array.isArray(value.skills?.zh) || !Array.isArray(value.skills?.en)) throw new Error('技能、社交链接或项目格式不正确');
}

function validateCv(value) {
  validateLocalized(value?.summary, '简历简介');
  if (!Array.isArray(value.experience) || !Array.isArray(value.education) || !Array.isArray(value.skills?.zh) || !Array.isArray(value.skills?.en)) throw new Error('简历经历、教育或技能格式不正确');
  for (const item of [...value.experience, ...value.education]) {
    validateLocalized(item?.role, '经历职位');
    validateLocalized(item?.org, '经历机构');
    if (typeof item.period !== 'string' || !Array.isArray(item.bullets)) throw new Error('经历条目格式不正确');
    for (const bullet of item.bullets) validateLocalized(bullet, '经历说明');
  }
}

function validateSite(value) {
  for (const key of ['identity', 'headline', 'intro', 'quote']) validateLocalized(value?.[key], key);
  const appearance = value?.appearance;
  if (!appearance || !/^#[0-9a-f]{6}$/i.test(appearance.accent) || !/^#[0-9a-f]{6}$/i.test(appearance.accentDark)) throw new Error('主题色格式不正确');
  if (!Number.isFinite(appearance.radius) || appearance.radius < 0 || appearance.radius > 32) throw new Error('圆角必须在 0–32 之间');
  if (!Number.isFinite(appearance.contentWidth) || appearance.contentWidth < 720 || appearance.contentWidth > 1280) throw new Error('内容宽度必须在 720–1280 之间');
}

function run(command, args, options = {}) {
  const { preserveStdout = false, ...spawnOptions } = options;
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, {
      cwd: projectRoot,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', NO_COLOR: '1' },
      shell: false,
      ...spawnOptions,
    });
    let stdout = '';
    let stderr = '';
    child.stdout?.on('data', (data) => { stdout += data; });
    child.stderr?.on('data', (data) => { stderr += data; });
    child.on('error', reject);
    child.on('close', (code) => resolvePromise({
      code,
      stdout: preserveStdout ? stdout : stdout.trim(),
      stderr: stderr.trim(),
    }));
  });
}

async function gitState() {
  const [statusResult, branchResult, remoteResult, logResult, nameResult, emailResult] = await Promise.all([
    run('git', ['status', '--porcelain=v1', '-z'], { preserveStdout: true }),
    run('git', ['branch', '--show-current']),
    run('git', ['remote', 'get-url', 'origin']),
    run('git', ['log', '-1', '--pretty=%h|%s|%cI']),
    run('git', ['config', 'user.name']),
    run('git', ['config', 'user.email']),
  ]);
  const entries = statusResult.stdout.split('\0').filter(Boolean);
  const files = [];
  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index];
    const status = entry.slice(0, 2);
    let path = entry.slice(3);
    // In -z mode, renames/copies are represented by an additional NUL path.
    if (status.includes('R') || status.includes('C')) {
      const originalPath = entries[index + 1];
      if (originalPath !== undefined) index += 1;
    }
    files.push({ status, path });
  }
  const [hash = '', subject = '', date = ''] = logResult.stdout.split('|');
  return {
    branch: branchResult.stdout,
    remote: remoteResult.stdout,
    files,
    identity: { name: nameResult.stdout, email: emailResult.stdout },
    lastCommit: { hash, subject, date },
  };
}

async function statePayload() {
  const posts = await listPosts();
  const [profile, cv, site, git] = await Promise.all([
    readJson('profile.json'), readJson('cv.json'), readJson('site.json'), gitState(),
  ]);
  return { ok: true, posts, collections: collectionsFrom(posts), profile, cv, site, git, previewUrl: 'http://127.0.0.1:4321/' };
}

async function validatePost(post) {
  if (!['zh', 'en'].includes(post.lang)) throw new Error('语言必须是 zh 或 en');
  if (!isSafeSlug(post.slug)) throw new Error('文件名只能包含小写字母、数字和连字符');
  if (!String(post.title || '').trim()) throw new Error('标题不能为空');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(post.pubDate || '') || Number.isNaN(Date.parse(post.pubDate))) throw new Error('发布日期格式不正确');
  if (post.collection?.slug && !isSafeSlug(post.collection.slug)) throw new Error('合集链接只能包含小写字母、数字和连字符');
  if (post.collection?.slug && !post.collection.name?.trim()) throw new Error('合集名称不能为空');
  if (post.collection?.order && (!Number.isInteger(Number(post.collection.order)) || Number(post.collection.order) < 1)) throw new Error('合集篇章顺序必须是正整数');
}

async function savePost(body) {
  const post = body.post || {};
  await validatePost(post);
  const target = assertInside(contentRoot, join(contentRoot, post.lang, `${post.slug}.md`));
  const oldFile = body.originalId ? assertInside(contentRoot, join(contentRoot, `${body.originalId}.md`)) : null;
  if (!oldFile || oldFile !== target) {
    try { await stat(target); throw new Error('目标文件名已存在'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  await mkdir(join(contentRoot, post.lang), { recursive: true });
  await writeFile(target, serializePost(post), 'utf8');
  if (oldFile && oldFile !== target) await rename(oldFile, join(trashRoot, `${Date.now()}-${body.originalId.replaceAll('/', '-')}.md`));
  return post;
}

async function movePostToTrash(id) {
  if (!/^(zh|en)\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id || '')) throw new Error('文章标识不正确');
  const source = assertInside(contentRoot, join(contentRoot, `${id}.md`));
  await mkdir(trashRoot, { recursive: true });
  const target = join(trashRoot, `${Date.now()}-${id.replace('/', '-')}.md`);
  await rename(source, target);
  return relative(projectRoot, target);
}

async function updateCollection(body) {
  const { lang, oldSlug, name, slug } = body;
  if (!['zh', 'en'].includes(lang) || !isSafeSlug(oldSlug) || !isSafeSlug(slug) || !String(name || '').trim()) throw new Error('合集信息不完整');
  const posts = await listPosts();
  const matches = posts.filter((post) => post.lang === lang && post.collection?.slug === oldSlug);
  for (const post of matches) {
    post.collection.name = name.trim();
    post.collection.slug = slug;
    await savePost({ post, originalId: post.id });
  }
  return matches.length;
}

async function uploadImage(body) {
  const filename = String(body.filename || '').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  if (!/^[a-z0-9][a-z0-9._-]*\.(png|jpe?g|webp|gif|svg)$/.test(filename)) throw new Error('图片文件名或格式不支持');
  const match = String(body.data || '').match(/^data:image\/(?:png|jpeg|webp|gif|svg\+xml);base64,(.+)$/);
  if (!match) throw new Error('图片数据无效');
  const buffer = Buffer.from(match[1], 'base64');
  if (buffer.length > 10 * 1024 * 1024) throw new Error('单张图片不能超过 10 MB');
  const dir = join(publicRoot, 'images', 'blog');
  await mkdir(dir, { recursive: true });
  let target = join(dir, filename);
  try { await stat(target); target = join(dir, `${Date.now()}-${filename}`); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  await writeFile(target, buffer);
  return `/images/blog/${target.split(sep).pop()}`;
}

async function startPreview() {
  const check = await new Promise((resolveCheck) => {
    const req = http.get('http://127.0.0.1:4321/', (res) => { res.resume(); resolveCheck(true); });
    req.on('error', () => resolveCheck(false));
    req.setTimeout(500, () => { req.destroy(); resolveCheck(false); });
  });
  if (check) return { running: true, reused: true };
  if (previewProcess && previewProcess.exitCode === null) return { running: true, reused: true };
  previewProcess = spawn(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'dev', '--', '--host', host, '--port', '4321'], {
    cwd: projectRoot, stdio: 'inherit', shell: false,
  });
  previewProcess.on('exit', () => { previewProcess = null; });
  return { running: true, reused: false };
}

async function publish(body) {
  const message = String(body.message || '').trim();
  const files = Array.isArray(body.files) ? body.files : [];
  if (!message || message.length > 120) throw new Error('请输入 1–120 字的提交说明');
  if (!files.length) throw new Error('请选择要发布的文件');
  const identity = await gitState();
  if (!identity.identity.name || !identity.identity.email) {
    return { ok: false, stage: 'identity', output: '尚未设置 Git 提交者名称和邮箱。请先在发布页点击“设置”，填写后保存到本仓库，再重新发布。' };
  }
  for (const file of files) {
    const gitInternalPath = typeof file === 'string' && (
      file === '.git' || file.startsWith('.git/') || file.includes('/.git/') || file.endsWith('/.git')
    );
    if (typeof file !== 'string' || file.split('/').includes('..') || file.startsWith('/') || file === 'BLOG_MAINTENANCE_GUIDE.md' || gitInternalPath) {
      throw new Error(`不能发布文件：${file}`);
    }
  }
  const currentFiles = new Set((await gitState()).files.map((file) => file.path));
  const missingFiles = files.filter((file) => !currentFiles.has(file));
  if (missingFiles.length) throw new Error(`所选路径已不存在或 Git 状态已变化，请刷新文件列表：${missingFiles.join(', ')}`);
  const staged = await run('git', ['diff', '--cached', '--name-only']);
  if (staged.code !== 0) throw new Error('无法读取 Git 暂存区');
  if (staged.stdout) throw new Error('Git 暂存区已有内容。为避免误提交，请先在终端提交或取消暂存后再使用工作台发布');
  const build = await run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build']);
  if (build.code !== 0) return { ok: false, stage: 'build', output: `${build.stdout}\n${build.stderr}`.trim() };
  const add = await run('git', ['add', '--', ...files]);
  if (add.code !== 0) return { ok: false, stage: 'add', output: `${add.stdout}\n${add.stderr}`.trim() };
  const commit = await run('git', ['commit', '-m', message]);
  if (commit.code !== 0) {
    const unstage = await run('git', ['restore', '--staged', '--', ...files]);
    const cleanup = unstage.code === 0
      ? '\n\n工作台已将本次暂存的文件移回普通改动，文件内容保留。'
      : `\n\n自动清理暂存区失败：${unstage.stderr || unstage.stdout}`;
    return { ok: false, stage: 'commit', output: `${commit.stdout}\n${commit.stderr}${cleanup}`.trim() };
  }
  const pull = await run('git', ['pull', '--rebase', '--autostash', 'origin', 'main']);
  if (pull.code !== 0) return { ok: false, stage: 'pull', output: `${pull.stdout}\n${pull.stderr}`.trim() };
  const push = await run('git', ['push', 'origin', 'main']);
  if (push.code !== 0) return { ok: false, stage: 'push', output: `${push.stdout}\n${push.stderr}`.trim() };
  return { ok: true, stage: 'done', output: [build.stdout, commit.stdout, pull.stdout, push.stdout, push.stderr].filter(Boolean).join('\n\n') };
}

async function pushExisting() {
  const pull = await run('git', ['pull', '--rebase', '--autostash', 'origin', 'main']);
  if (pull.code !== 0) return { ok: false, stage: 'pull', output: `${pull.stdout}\n${pull.stderr}`.trim() };
  const push = await run('git', ['push', 'origin', 'main']);
  if (push.code !== 0) return { ok: false, stage: 'push', output: `${push.stdout}\n${push.stderr}`.trim() };
  return { ok: true, stage: 'done', output: [pull.stdout, push.stdout, push.stderr].filter(Boolean).join('\n\n') || '本地与 GitHub 已同步' };
}

function authorized(req) {
  const origin = req.headers.origin;
  if (origin && origin !== `http://${host}:${port}`) return false;
  return req.headers['x-studio-token'] === token;
}

async function handleApi(req, res, pathname) {
  if (!authorized(req)) return fail(res, 403, '请求未授权');
  try {
    if (req.method === 'GET' && pathname === '/api/state') return send(res, 200, await statePayload());
    const body = await jsonBody(req);
    if (req.method === 'PUT' && pathname === '/api/post') {
      await mkdir(trashRoot, { recursive: true });
      await savePost(body);
      return send(res, 200, { ok: true });
    }
    if (req.method === 'DELETE' && pathname === '/api/post') return send(res, 200, { ok: true, trash: await movePostToTrash(body.id) });
    if (req.method === 'PUT' && pathname === '/api/collection') return send(res, 200, { ok: true, updated: await updateCollection(body) });
    if (req.method === 'PUT' && pathname === '/api/profile') { validateProfile(body.value); await writeJson('profile.json', body.value); return send(res, 200, { ok: true }); }
    if (req.method === 'PUT' && pathname === '/api/cv') { validateCv(body.value); await writeJson('cv.json', body.value); return send(res, 200, { ok: true }); }
    if (req.method === 'PUT' && pathname === '/api/site') { validateSite(body.value); await writeJson('site.json', body.value); return send(res, 200, { ok: true }); }
    if (req.method === 'POST' && pathname === '/api/image') return send(res, 200, { ok: true, path: await uploadImage(body) });
    if (req.method === 'POST' && pathname === '/api/preview') return send(res, 200, { ok: true, ...(await startPreview()) });
    if (req.method === 'POST' && pathname === '/api/build') {
      const result = await run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build']);
      return send(res, result.code === 0 ? 200 : 422, { ok: result.code === 0, output: `${result.stdout}\n${result.stderr}`.trim() });
    }
    if (req.method === 'PUT' && pathname === '/api/git-identity') {
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim();
      if (!name || name.length > 100) throw new Error('提交者名称不能为空且不能超过 100 个字符');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) throw new Error('请输入有效的提交者邮箱');
      const setName = await run('git', ['config', 'user.name', name]);
      if (setName.code !== 0) throw new Error(setName.stderr || '无法保存提交者名称');
      const setEmail = await run('git', ['config', 'user.email', email]);
      if (setEmail.code !== 0) throw new Error(setEmail.stderr || '无法保存提交者邮箱');
      return send(res, 200, { ok: true });
    }
    if (req.method === 'POST' && pathname === '/api/unstage') {
      const files = Array.isArray(body.files) ? body.files : [];
      if (!files.length) throw new Error('请选择需要取消暂存的文件');
      const current = new Map((await gitState()).files.map((file) => [file.path, file.status]));
      const invalid = files.filter((file) => !current.has(file) || current.get(file)[0] === ' ');
      if (invalid.length) throw new Error(`这些文件当前没有已暂存改动：${invalid.join(', ')}`);
      const result = await run('git', ['restore', '--staged', '--', ...files]);
      if (result.code !== 0) throw new Error(result.stderr || '取消暂存失败');
      return send(res, 200, { ok: true });
    }
    if (req.method === 'POST' && pathname === '/api/publish') {
      const result = await publish(body);
      return send(res, result.ok ? 200 : 422, result);
    }
    if (req.method === 'POST' && pathname === '/api/push') {
      const result = await pushExisting();
      return send(res, result.ok ? 200 : 422, result);
    }
    return fail(res, 404, '接口不存在');
  } catch (error) {
    return fail(res, 400, error.message);
  }
}

async function serveStatic(res, pathname) {
  const name = pathname === '/' ? 'index.html' : pathname.slice(1);
  if (!/^[a-zA-Z0-9._/-]+$/.test(name) || name.includes('..')) return fail(res, 404, '文件不存在');
  const file = assertInside(studioDir, join(studioDir, name));
  try {
    const info = await stat(file);
    if (!info.isFile()) throw new Error('not file');
    let content = await readFile(file);
    if (name === 'index.html') content = Buffer.from(content.toString('utf8').replace('__STUDIO_TOKEN__', token));
    send(res, 200, content, mime[extname(file)] || 'application/octet-stream');
  } catch {
    fail(res, 404, '文件不存在');
  }
}

await mkdir(trashRoot, { recursive: true });
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${host}:${port}`);
  if (url.pathname.startsWith('/api/')) return handleApi(req, res, url.pathname);
  if (!['GET', 'HEAD'].includes(req.method)) return fail(res, 405, '不支持的方法');
  return serveStatic(res, url.pathname);
});

server.listen(port, host, async () => {
  console.log(`\n  PaperTwo 博客工作台已启动`);
  console.log(`  管理地址：http://${host}:${port}`);
  console.log(`  博客预览：http://${host}:4321\n`);
  await startPreview();
});

function shutdown() {
  if (previewProcess && previewProcess.exitCode === null) previewProcess.kill('SIGTERM');
  server.close(() => process.exit(0));
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
