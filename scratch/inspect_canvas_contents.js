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
        const contents = document.querySelector('.WorkspacePositioner .contents');
        if (!contents) return { found: false };
        
        function inspect(el, depth = 0) {
          if (!el || depth > 4) return null;
          return {
            tag: el.tagName,
            className: el.className,
            id: el.id,
            style: el.getAttribute('style'),
            transform: window.getComputedStyle(el).transform,
            rect: el.getBoundingClientRect(),
            childCount: el.children.length,
            children: Array.from(el.children).map(c => inspect(c, depth + 1)).filter(Boolean)
          };
        }

        return inspect(contents);
      })()`,
      returnByValue: true
    });
    console.log('Contents structure:', JSON.stringify(res, null, 2));
    ws.close();
  }

  run();
};
