const ws = new WebSocket('ws://127.0.0.1:9222/devtools/page/2F55E56EE3F9D44731D7AF817C69EE25');

ws.onopen = () => {
  let id = 1;

  function call(method, params = {}) {
    return new Promise((resolve) => {
      const msgId = id++;
      const handler = (evt) => {
        const data = JSON.parse(evt.data);
        if (data.id === msgId) {
          ws.removeEventListener('message', handler);
          resolve(data.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });
  }

  async function run() {
    const res = await call('Runtime.evaluate', {
      expression: `(() => {
        const root = document.getElementById('export-root');
        if (!root || root.children.length < 2) return { found: false };
        const container = root.children[1];

        return Array.from(container.children).map(c => ({
          tag: c.tagName,
          className: c.className,
          id: c.id,
          style: c.getAttribute('style'),
          rect: c.getBoundingClientRect(),
          childCount: c.children.length,
          innerHTMLSnippet: c.innerHTML.slice(0, 150)
        }));
      })()`,
      returnByValue: true
    });
    console.log('Export root elements container:', JSON.stringify(res, null, 2));
    ws.close();
  }

  run();
};
