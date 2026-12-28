const root = document.documentElement;
const menu = document.querySelector<HTMLButtonElement>('.menu-mobile')!;
const navigation = document.querySelector<HTMLElement>('#navigation')!;
const themeButton = document.querySelector<HTMLButtonElement>('[data-theme-toggle]')!;
const dialog = document.querySelector<HTMLDialogElement>('#search')!;
const input = dialog.querySelector('input')!;
const results = document.querySelector<HTMLElement>('#results')!;

function setMenu(open: boolean) {
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('is-open', open);
}
menu.onclick = () => setMenu(!navigation.classList.contains('is-open'));
document.addEventListener('click', event => {
  if (!(event.target as Element).closest('.mast')) setMenu(false);
});
function labelTheme() {
  themeButton.title = root.dataset.theme === 'dark' ? '切换浅色模式' : '切换深色模式';
  themeButton.setAttribute('aria-label', themeButton.title);
}
labelTheme();
themeButton.onclick = () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  labelTheme();
  try { localStorage.setItem('quinny.theme', root.dataset.theme); } catch {}
};

type Result = { title: string; href: string; content: string; category: string };
let index: Result[] | undefined;
function renderResults() {
  if (!index) return;
  const term = input.value.trim().toLowerCase();
  const matches = term ? index.filter(item => item.content.includes(term)) : index.slice(0, 4);
  results.replaceChildren();
  const status = document.createElement('p');
  status.textContent = term ? (matches.length ? '找到 ' + matches.length + ' 条结果' : '没有找到相关内容') : '最近发布';
  results.append(status);
  for (const match of matches) {
    const link = document.createElement('a');
    link.href = match.href;
    const category = document.createElement('small');
    category.textContent = match.category;
    link.append(match.title, category);
    results.append(link);
  }
}
async function showSearch() {
  setMenu(false);
  dialog.showModal();
  input.focus();
  if (!index) {
    results.textContent = '正在载入…';
    try {
      const response = await fetch(dialog.dataset.index!);
      if (!response.ok) throw new Error();
      index = await response.json();
    } catch {
      results.textContent = '暂时无法载入索引，请关闭后重试。';
    }
  }
  renderResults();
}
document.querySelector<HTMLButtonElement>('[data-search]')!.onclick = showSearch;
input.oninput = renderResults;
dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('is-open')) {
    setMenu(false);
    menu.focus();
  }
  if ((event.key === '/' || ((event.ctrlKey || event.metaKey) && event.key === 'k')) &&
      !document.querySelector('dialog[open]') && !(event.target as Element)?.closest('input,textarea,[contenteditable]')) {
    event.preventDefault();
    showSearch();
  }
});
