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
        const all = Array.from(document.querySelectorAll('*'));
        const matches = all.filter(el => {
          const c = (el.className && typeof el.className === 'string') ? el.className.toLowerCase() : '';
          return c.includes('board') || c.includes('canvas') || c.includes('surface') || c.includes('viewport');
        });

        return matches.map(m => ({
          tag: m.tagName,
          className: m.className,
          id: m.id,
          rect: m.getBoundingClientRect(),
          childCount: m.children.length
        }));
      })()`,
      returnByValue: true
    });
    console.log('Matches:', JSON.stringify(res, null, 2));
    ws.close();
  }

  run();
};
