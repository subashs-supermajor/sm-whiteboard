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
        // Find canvas viewport and containers
        const main = document.querySelector('main, [role=\"main\"], .Canvas, .Workspace, .BoardView, .board-view') || document.body;
        
        function getTree(el, depth = 0) {
          if (depth > 6) return null;
          return {
            tag: el.tagName,
            id: el.id,
            className: el.className,
            style: el.getAttribute('style'),
            role: el.getAttribute('role'),
            childCount: el.children.length,
            children: Array.from(el.children).slice(0, 10).map(c => getTree(c, depth + 1)).filter(Boolean)
          };
        }

        const appShell = document.querySelector('.AppShell, .app, #app') || document.body.firstElementChild;
        return getTree(appShell);
      })()`,
      returnByValue: true
    });
    console.log('AppShell DOM Tree:', JSON.stringify(res, null, 2));
    ws.close();
  }

  run();
};
