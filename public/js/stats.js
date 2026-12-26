// Fill the home page cards with real counts
fetch('/api/stats').then((r) => r.json()).then(({ success, data }) => {
  if (!success) return;
  const labels = [
    `${data.updates} construction updates`,
    `${data.activeDisruptions} active disruptions`,
    `${data.guides} access guides`
  ];
  const walker = document.createTreeWalker(document.getElementById('home'), NodeFilter.SHOW_TEXT);
  const old = [/active work packages/, /active disruptions/, /area access guides/];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const i = old.findIndex((pattern) => /^\s*\d+ /.test(node.textContent) && pattern.test(node.textContent));
    if (i >= 0) node.textContent = labels[i];
  }
}).catch(() => {});
