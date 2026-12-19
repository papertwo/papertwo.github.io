const token = JSON.parse(document.querySelector('#studio-token').textContent);
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
let state = null;
let activeFilter = 'all';
let activePostId = null;
let toastTimer = null;

const viewMeta = {
  dashboard: ['总览', '开始创作吧'],
  posts: ['文章', '文章编辑器'],
  collections: ['合集', '管理文章合集'],
  profile: ['个人页面', '编辑个人页面'],
  publish: ['发布', '检查并发布到 GitHub'],
};

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { 'content-type': 'application/json', 'x-studio-token': token, ...(options.headers || {}) },
  });
  const data = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
  if (!response.ok) {
    const error = new Error(data.error || data.output || '请求失败');
    error.data = data;
    throw error;
  }
  return data;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char]);
}

function formatDate(value) {
  if (!value) return '未设置日期';
  return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(`${value}T00:00:00`));
}

function toast(message, kind = 'success') {
  const element = $('#toast');
  element.textContent = message;
  element.className = `toast show ${kind === 'error' ? 'error' : ''}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { element.className = 'toast'; }, 3000);
}

function setSaving(label) {
  $('#save-state').textContent = label;
}

function splitList(value) {
  return String(value || '').split(/[,，\n]/).map((item) => item.trim()).filter(Boolean);
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

async function reload({ quiet = false } = {}) {
  if (!quiet) setSaving('正在同步…');
  try {
    state = await api('/api/state');
    renderAll();
    setSaving('已同步');
  } catch (error) {
    setSaving('同步失败');
    toast(error.message, 'error');
  }
}

function showView(name) {
  $$('.view').forEach((view) => view.classList.toggle('active', view.id === `view-${name}`));
  $$('.nav-item').forEach((item) => item.classList.toggle('active', item.dataset.view === name));
  $('#breadcrumb').textContent = `博客工作台 / ${viewMeta[name][0]}`;
  $('#view-title').textContent = viewMeta[name][1];
  if (name === 'publish') reload({ quiet: true });
}

function renderAll() {
  renderDashboard();
  renderPostList();
  renderCollectionOptions();
  renderCollections();
  renderProfile();
  renderChanges();
  renderIdentity();
}

function renderDashboard() {
  const published = state.posts.filter((post) => !post.draft).length;
  const drafts = state.posts.length - published;
  $('#stat-posts').textContent = state.posts.length;
  $('#stat-published').textContent = `${published} 篇已公开`;
  $('#stat-drafts').textContent = drafts;
  $('#stat-collections').textContent = state.collections.length;
  $('#stat-changes').textContent = state.git.files.length;
  const recent = state.posts.slice(0, 5);
  $('#recent-posts').innerHTML = recent.length ? recent.map((post) => `
    <div class="recent-item" data-open-post="${escapeHtml(post.id)}">
      <div><strong>${escapeHtml(post.title)}</strong><small>${post.lang === 'zh' ? '中文' : 'English'} · ${formatDate(post.pubDate)}${post.collection ? ` · ${escapeHtml(post.collection.name)}` : ''}</small></div>
      <span class="badge ${post.draft ? 'draft' : ''}">${post.draft ? '草稿' : '已公开'}</span>
    </div>`).join('') : '<p class="form-help">还没有文章，开始写第一篇吧。</p>';
  const last = state.git.lastCommit;
  $('#git-summary-text').textContent = state.git.files.length
    ? `${state.git.branch || 'main'} 分支有 ${state.git.files.length} 个文件待发布；上次提交 ${last.hash} ${last.subject}`
    : `${state.git.branch || 'main'} 分支已同步；上次提交 ${last.hash} ${last.subject}`;
}

function filteredPosts() {
  const query = $('#post-search').value.trim().toLowerCase();
  return state.posts.filter((post) => {
    const matchesFilter = activeFilter === 'all' || post.lang === activeFilter || (activeFilter === 'draft' && post.draft);
    const haystack = `${post.title} ${post.description} ${(post.tags || []).join(' ')} ${post.collection?.name || ''}`.toLowerCase();
    return matchesFilter && (!query || haystack.includes(query));
  });
}

function renderPostList() {
  const posts = filteredPosts();
  $('#post-list').innerHTML = posts.length ? posts.map((post) => `
    <button class="post-list-item ${post.id === activePostId ? 'active' : ''}" data-open-post="${escapeHtml(post.id)}">
      <strong>${escapeHtml(post.title)}</strong>
      <div><span>${post.lang === 'zh' ? '中文' : 'EN'}</span><span>·</span><span>${formatDate(post.pubDate)}</span>${post.draft ? '<span class="badge draft">草稿</span>' : ''}</div>
    </button>`).join('') : '<div class="empty-block"><p>没有匹配的文章</p></div>';
}

function renderCollectionOptions(lang = $('#post-lang')?.value || 'zh', selected = '') {
  const options = state.collections.filter((item) => item.lang === lang);
  const select = $('#post-collection-select');
  select.innerHTML = '<option value="">不加入合集</option>' + options.map((item) => `<option value="${escapeHtml(item.slug)}" ${item.slug === selected ? 'selected' : ''}>${escapeHtml(item.name)}</option>`).join('');
}

function openPost(id) {
  const post = state.posts.find((item) => item.id === id);
  if (!post) return;
  activePostId = id;
  showView('posts');
  $('#editor-empty').classList.add('hidden');
  $('#post-editor').classList.remove('hidden');
  $('#editor-mode').textContent = 'EDITING POST';
  $('#editor-heading').textContent = post.title;
  $('#post-original-id').value = post.id;
  $('#post-title').value = post.title;
  $('#post-slug').value = post.slug;
  $('#post-description').value = post.description || '';
  $('#post-lang').value = post.lang;
  $('#post-date').value = post.pubDate.slice(0, 10);
  $('#post-draft').value = String(post.draft);
  $('#post-tags').value = (post.tags || []).join(', ');
  renderCollectionOptions(post.lang, post.collection?.slug || '');
  $('#post-collection-name').value = post.collection?.name || '';
  $('#post-collection-slug').value = post.collection?.slug || '';
  $('#post-collection-order').value = post.collection?.order || '';
  $('#post-body').value = post.body || '';
  $('#trash-post').classList.remove('hidden');
  updateWordCount();
  renderPostList();
}

function newPost() {
  activePostId = null;
  showView('posts');
  $('#editor-empty').classList.add('hidden');
  $('#post-editor').classList.remove('hidden');
  $('#post-editor').reset();
  $('#editor-mode').textContent = 'NEW POST';
  $('#editor-heading').textContent = '新建文章';
  $('#post-original-id').value = '';
  $('#post-lang').value = 'zh';
  $('#post-date').value = new Date().toLocaleDateString('en-CA');
  $('#post-draft').value = 'true';
  $('#trash-post').classList.add('hidden');
  renderCollectionOptions('zh');
  updateWordCount();
  renderPostList();
  setTimeout(() => $('#post-title').focus(), 0);
}

function postFromForm() {
  const collectionSlug = $('#post-collection-slug').value.trim();
  return {
    title: $('#post-title').value.trim(),
    slug: $('#post-slug').value.trim(),
    description: $('#post-description').value.trim(),
    lang: $('#post-lang').value,
    pubDate: $('#post-date').value,
    draft: $('#post-draft').value === 'true',
    tags: splitList($('#post-tags').value),
    collection: collectionSlug ? {
      name: $('#post-collection-name').value.trim(),
      slug: collectionSlug,
      order: Number($('#post-collection-order').value || 1),
    } : null,
    body: $('#post-body').value,
  };
}

async function savePost(event) {
  event.preventDefault();
  const post = postFromForm();
  setSaving('正在保存…');
  try {
    await api('/api/post', { method: 'PUT', body: JSON.stringify({ originalId: $('#post-original-id').value || null, post }) });
    toast(post.draft ? '草稿已保存' : '文章已保存');
    activePostId = `${post.lang}/${post.slug}`;
    await reload({ quiet: true });
    openPost(activePostId);
  } catch (error) {
    toast(error.message, 'error');
  } finally {
    setSaving('已同步');
  }
}

function renderCollections() {
  $('#collection-empty').classList.toggle('hidden', state.collections.length > 0);
  $('#collection-grid').innerHTML = state.collections.map((item) => `
    <article class="panel collection-card-studio" data-collection="${escapeHtml(item.lang)}/${escapeHtml(item.slug)}">
      <header><div><span class="badge">${item.lang === 'zh' ? '中文' : 'English'}</span><h3>${escapeHtml(item.name)}</h3><p>/collections/${escapeHtml(item.slug)} · ${item.posts.length} 篇</p></div><button class="text-btn" data-edit-collection>编辑</button></header>
      <form class="hidden collection-edit"><label><span>合集名称</span><input name="name" value="${escapeHtml(item.name)}" /></label><label><span>合集链接</span><input name="slug" value="${escapeHtml(item.slug)}" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" /></label><button class="primary" type="submit">保存到所有文章</button></form>
      <ol>${item.posts.map((post) => `<li><button class="text-btn" data-open-post="${escapeHtml(post.id)}">${escapeHtml(post.title)}</button></li>`).join('')}</ol>
    </article>`).join('');
}

function renderProfile() {
  const p = state.profile;
  $('#profile-name').value = p.name || '';
  $('#profile-name-en').value = p.nameEn || '';
  $('#profile-avatar').value = p.avatarText || '';
  for (const key of ['role', 'tagline', 'about', 'location']) for (const lang of ['zh', 'en']) $(`#profile-${key}-${lang}`).value = p[key]?.[lang] || '';
  $('#profile-email').value = p.email || '';
  $('#profile-skills-zh').value = (p.skills?.zh || []).join(', ');
  $('#profile-skills-en').value = (p.skills?.en || []).join(', ');
  $('#profile-socials').value = (p.socials || []).map((item) => `${item.label} | ${item.url}`).join('\n');
  $('#profile-project-json').value = JSON.stringify(p.projects || [], null, 2);
  $('#cv-json').value = JSON.stringify(state.cv, null, 2);
  const site = state.site;
  for (const key of ['identity', 'headline', 'intro', 'quote']) for (const lang of ['zh', 'en']) $(`#site-${key}-${lang}`).value = site[key]?.[lang] || '';
  $('#site-accent').value = site.appearance.accent;
  $('#site-accent-dark').value = site.appearance.accentDark;
  $('#site-radius').value = site.appearance.radius;
  $('#site-width').value = site.appearance.contentWidth;
}

function profileBasicFromForm() {
  const value = clone(state.profile);
  value.name = $('#profile-name').value.trim();
  value.nameEn = $('#profile-name-en').value.trim();
  value.avatarText = $('#profile-avatar').value.trim();
  for (const key of ['role', 'tagline', 'about', 'location']) for (const lang of ['zh', 'en']) value[key][lang] = $(`#profile-${key}-${lang}`).value.trim();
  value.email = $('#profile-email').value.trim();
  value.skills.zh = splitList($('#profile-skills-zh').value);
  value.skills.en = splitList($('#profile-skills-en').value);
  return value;
}

async function saveProfileBasic(event) {
  event.preventDefault();
  try {
    await api('/api/profile', { method: 'PUT', body: JSON.stringify({ value: profileBasicFromForm() }) });
    toast('基础资料已保存');
    await reload({ quiet: true });
  } catch (error) { toast(error.message, 'error'); }
}

async function saveProjects(event) {
  event.preventDefault();
  try {
    const value = clone(state.profile);
    value.socials = $('#profile-socials').value.split('\n').filter((line) => line.trim()).map((line) => {
      const [label, ...url] = line.split('|');
      if (!label?.trim() || !url.join('|').trim()) throw new Error(`社交链接格式错误：${line}`);
      return { label: label.trim(), url: url.join('|').trim() };
    });
    value.projects = JSON.parse($('#profile-project-json').value);
    if (!Array.isArray(value.projects)) throw new Error('项目数据必须是数组');
    await api('/api/profile', { method: 'PUT', body: JSON.stringify({ value }) });
    toast('项目与社交链接已保存');
    await reload({ quiet: true });
  } catch (error) { toast(error.message, 'error'); }
}

async function saveCv(event) {
  event.preventDefault();
  try {
    const value = JSON.parse($('#cv-json').value);
    await api('/api/cv', { method: 'PUT', body: JSON.stringify({ value }) });
    toast('简历已保存');
    await reload({ quiet: true });
  } catch (error) { toast(`简历未保存：${error.message}`, 'error'); }
}

async function saveSite(event) {
  event.preventDefault();
  try {
    const value = clone(state.site);
    for (const key of ['identity', 'headline', 'intro', 'quote']) for (const lang of ['zh', 'en']) value[key][lang] = $(`#site-${key}-${lang}`).value.trim();
    value.appearance = {
      accent: $('#site-accent').value,
      accentDark: $('#site-accent-dark').value,
      radius: Number($('#site-radius').value),
      contentWidth: Number($('#site-width').value),
    };
    await api('/api/site', { method: 'PUT', body: JSON.stringify({ value }) });
    toast('首页与外观已保存');
    await reload({ quiet: true });
  } catch (error) { toast(error.message, 'error'); }
}

function renderChanges() {
  const files = state.git.files;
  $('#change-list').innerHTML = files.length ? files.map((file) => `
    <label class="change-item"><input type="checkbox" value="${escapeHtml(file.path)}" checked /><span class="change-code">${escapeHtml(file.status.trim() || 'M')}</span><span class="change-path" title="${escapeHtml(file.path)}">${escapeHtml(file.path)}</span></label>`).join('') : '<p class="form-help">没有待发布的文件，工作区很干净。</p>';
  $('#unstage-button').classList.toggle('hidden', !files.some((file) => file.status[0] !== ' '));
}

function renderIdentity() {
  const identity = state.git.identity || { name: '', email: '' };
  $('#identity-status').textContent = identity.name && identity.email
    ? `${identity.name} · ${identity.email}`
    : '尚未配置名称和邮箱，首次发布前需要设置';
  $('#identity-name').value = identity.name;
  $('#identity-email').value = identity.email;
}

async function runBuild() {
  const button = $('#run-build');
  button.disabled = true;
  button.textContent = '检查中…';
  $('#build-icon').className = 'check-icon neutral';
  $('#build-icon').textContent = '…';
  $('#build-title').textContent = '正在构建整个网站';
  try {
    const result = await api('/api/build', { method: 'POST', body: '{}' });
    $('#build-icon').className = 'check-icon success';
    $('#build-icon').textContent = '✓';
    $('#build-title').textContent = '构建检查通过';
    $('#build-description').textContent = '文章、数据和所有页面都能正常生成，可以发布。';
    $('#build-output').textContent = result.output;
    $('#build-output').classList.remove('hidden');
    toast('构建检查通过');
  } catch (error) {
    $('#build-icon').className = 'check-icon error';
    $('#build-icon').textContent = '!';
    $('#build-title').textContent = '构建失败';
    $('#build-description').textContent = '请根据下方信息修复后再发布。';
    $('#build-output').textContent = error.data?.output || error.message;
    $('#build-output').classList.remove('hidden');
    toast('构建失败', 'error');
  } finally {
    button.disabled = false;
    button.textContent = '重新检查';
  }
}

async function publish() {
  const files = $$('#change-list input:checked').map((input) => input.value);
  const message = $('#commit-message').value.trim();
  if (!files.length) return toast('请至少选择一个待发布文件', 'error');
  if (!message) return toast('请填写提交说明', 'error');
  const confirmed = await confirmAction('确认发布到 GitHub？', `将提交 ${files.length} 个文件并推送到 main。推送成功后会自动部署公开网站。`);
  if (!confirmed) return;
  const button = $('#publish-button');
  button.disabled = true;
  button.textContent = '正在发布…';
  const output = $('#publish-output');
  output.textContent = '正在构建、提交、同步并推送，请不要关闭工作台…';
  output.classList.remove('hidden');
  try {
    const result = await api('/api/publish', { method: 'POST', body: JSON.stringify({ files, message }) });
    output.textContent = result.output || '发布成功';
    toast('已推送到 GitHub，自动部署已经开始');
    $('#commit-message').value = '';
    await reload({ quiet: true });
  } catch (error) {
    const stage = error.data?.stage ? `（${error.data.stage} 阶段）` : '';
    output.textContent = `${stage}\n${error.data?.output || error.message}`;
    toast(`发布未完成${stage}`, 'error');
    await reload({ quiet: true });
  } finally {
    button.disabled = false;
    button.textContent = '发布到 GitHub ↑';
  }
}

async function pushExisting() {
  if (!(await confirmAction('同步已有提交？', '将从 GitHub 同步 main 分支，并推送本地尚未上传的提交。未提交的文件不会被加入。'))) return;
  const button = $('#push-button');
  const output = $('#publish-output');
  button.disabled = true;
  output.textContent = '正在同步远端并推送已有提交…';
  output.classList.remove('hidden');
  try {
    const result = await api('/api/push', { method: 'POST', body: '{}' });
    output.textContent = result.output;
    toast('本地提交已与 GitHub 同步');
    await reload({ quiet: true });
  } catch (error) {
    output.textContent = error.data?.output || error.message;
    toast('同步未完成', 'error');
  } finally {
    button.disabled = false;
  }
}

async function saveIdentity(event) {
  event.preventDefault();
  try {
    await api('/api/git-identity', { method: 'PUT', body: JSON.stringify({ name: $('#identity-name').value, email: $('#identity-email').value }) });
    $('#identity-form').classList.add('hidden');
    toast('Git 提交者信息已保存到本仓库');
    await reload({ quiet: true });
  } catch (error) { toast(error.message, 'error'); }
}

async function unstageSelected() {
  const selected = $$('#change-list input:checked').map((input) => input.value);
  const staged = selected.filter((path) => state.git.files.find((file) => file.path === path)?.status[0] !== ' ');
  if (!staged.length) return toast('请选择至少一个已暂存文件', 'error');
  if (!(await confirmAction('取消这些文件的暂存？', `会将 ${staged.length} 个文件移回普通改动，文件内容不会删除。`))) return;
  try {
    await api('/api/unstage', { method: 'POST', body: JSON.stringify({ files: staged }) });
    toast('已取消暂存，文件内容保留');
    await reload({ quiet: true });
  } catch (error) { toast(error.message, 'error'); }
}

function confirmAction(title, message) {
  const dialog = $('#confirm-dialog');
  $('#confirm-title').textContent = title;
  $('#confirm-message').textContent = message;
  dialog.showModal();
  return new Promise((resolvePromise) => dialog.addEventListener('close', () => resolvePromise(dialog.returnValue === 'confirm'), { once: true }));
}

function updateWordCount() {
  const text = $('#post-body').value;
  const cjk = (text.match(/[\u3400-\u9fff]/g) || []).length;
  const words = (text.replace(/[\u3400-\u9fff]/g, ' ').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
  $('#word-count').textContent = `${cjk + words} 字 · ${text.length} 字符`;
}

function insertMarkdown(type) {
  const textarea = $('#post-body');
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const selected = textarea.value.slice(start, end);
  const patterns = {
    heading: [`## ${selected || '小标题'}`, 3],
    bold: [`**${selected || '重点内容'}**`, 2],
    italic: [`*${selected || '文字'}*`, 1],
    link: [`[${selected || '链接文字'}](https://example.com)`, 1],
    quote: [`> ${selected || '引用内容'}`, 2],
    code: selected.includes('\n') ? [`\`\`\`\n${selected || '代码'}\n\`\`\``, 4] : [`\`${selected || 'code'}\``, 1],
  };
  const [replacement] = patterns[type];
  textarea.setRangeText(replacement, start, end, 'end');
  textarea.focus();
  updateWordCount();
}

async function uploadImage(file) {
  if (!file) return;
  const reader = new FileReader();
  const data = await new Promise((resolveRead, reject) => { reader.onload = () => resolveRead(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
  try {
    const result = await api('/api/image', { method: 'POST', body: JSON.stringify({ filename: file.name, data }) });
    const textarea = $('#post-body');
    textarea.setRangeText(`![图片说明](${result.path})`, textarea.selectionStart, textarea.selectionEnd, 'end');
    toast('图片已上传并插入正文');
  } catch (error) { toast(error.message, 'error'); }
  $('#image-upload').value = '';
}

document.addEventListener('click', async (event) => {
  const nav = event.target.closest('[data-view]');
  if (nav) showView(nav.dataset.view);
  const go = event.target.closest('[data-go]');
  if (go) showView(go.dataset.go);
  if (event.target.closest('[data-action="new-post"]')) newPost();
  const postLink = event.target.closest('[data-open-post]');
  if (postLink) openPost(postLink.dataset.openPost);
  const filter = event.target.closest('[data-filter]');
  if (filter) {
    activeFilter = filter.dataset.filter;
    $$('.segmented [data-filter]').forEach((button) => button.classList.toggle('active', button === filter));
    renderPostList();
  }
  const profileTab = event.target.closest('[data-profile-tab]');
  if (profileTab) {
    $$('.profile-tabs button').forEach((button) => button.classList.toggle('active', button === profileTab));
    $$('.profile-pane').forEach((pane) => pane.classList.toggle('active', pane.id === `profile-${profileTab.dataset.profileTab}`));
  }
  const editCollection = event.target.closest('[data-edit-collection]');
  if (editCollection) editCollection.closest('.collection-card-studio').querySelector('.collection-edit').classList.toggle('hidden');
  const md = event.target.closest('[data-md]');
  if (md) insertMarkdown(md.dataset.md);
});

$('#post-editor').addEventListener('submit', savePost);
$('#profile-basic').addEventListener('submit', saveProfileBasic);
$('#profile-projects').addEventListener('submit', saveProjects);
$('#profile-cv').addEventListener('submit', saveCv);
$('#profile-appearance').addEventListener('submit', saveSite);
$('#post-search').addEventListener('input', renderPostList);
$('#post-body').addEventListener('input', updateWordCount);
$('#post-lang').addEventListener('change', () => {
  renderCollectionOptions($('#post-lang').value);
  $('#post-collection-name').value = '';
  $('#post-collection-slug').value = '';
  $('#post-collection-order').value = '';
});
$('#post-title').addEventListener('input', () => {
  if (!$('#post-original-id').value && !$('#post-slug').dataset.touched) {
    $('#post-slug').value = $('#post-title').value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
});
$('#post-slug').addEventListener('input', () => { $('#post-slug').dataset.touched = 'true'; });
$('#post-collection-select').addEventListener('change', (event) => {
  const item = state.collections.find((collection) => collection.lang === $('#post-lang').value && collection.slug === event.target.value);
  $('#post-collection-name').value = item?.name || '';
  $('#post-collection-slug').value = item?.slug || '';
  $('#post-collection-order').value = item ? Math.max(0, ...item.posts.map((post) => post.order || 0)) + 1 : '';
});
$('#image-upload').addEventListener('change', (event) => uploadImage(event.target.files[0]));
$('#refresh').addEventListener('click', () => reload());
$('#reload-git').addEventListener('click', () => reload());
$('#run-build').addEventListener('click', runBuild);
$('#publish-button').addEventListener('click', publish);
$('#push-button').addEventListener('click', pushExisting);
$('#edit-identity').addEventListener('click', () => $('#identity-form').classList.toggle('hidden'));
$('#identity-form').addEventListener('submit', saveIdentity);
$('#unstage-button').addEventListener('click', unstageSelected);
$('#preview-post').addEventListener('click', async () => {
  try {
    await api('/api/preview', { method: 'POST', body: '{}' });
    const post = postFromForm();
    const prefix = post.lang === 'en' ? '/en' : '';
    window.open(`http://127.0.0.1:4321${prefix}/blog/${post.slug}`, '_blank', 'noopener');
  } catch (error) { toast(error.message, 'error'); }
});
$('#trash-post').addEventListener('click', async () => {
  const id = $('#post-original-id').value;
  if (!id || !(await confirmAction('把文章移到回收区？', '文章会从博客中移除，但原文件会保存在本机 .blog-studio/trash 中，可以手动恢复。'))) return;
  try {
    await api('/api/post', { method: 'DELETE', body: JSON.stringify({ id }) });
    toast('文章已移到本地回收区');
    activePostId = null;
    $('#post-editor').classList.add('hidden');
    $('#editor-empty').classList.remove('hidden');
    await reload({ quiet: true });
  } catch (error) { toast(error.message, 'error'); }
});
$('#collection-grid').addEventListener('submit', async (event) => {
  const form = event.target.closest('.collection-edit');
  if (!form) return;
  event.preventDefault();
  const card = form.closest('[data-collection]');
  const [lang, oldSlug] = card.dataset.collection.split('/');
  try {
    const result = await api('/api/collection', { method: 'PUT', body: JSON.stringify({ lang, oldSlug, name: form.elements.name.value, slug: form.elements.slug.value }) });
    toast(`已更新 ${result.updated} 篇文章的合集信息`);
    await reload({ quiet: true });
  } catch (error) { toast(error.message, 'error'); }
});

reload();
