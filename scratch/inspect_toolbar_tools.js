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
        const toolbar = document.querySelector('.ToolbarContainer');
        if (!toolbar) return { found: false };

        const tools = Array.from(toolbar.querySelectorAll('.Tool, [class*=\"element-tool\"]')).map(t => ({
          className: t.className,
          id: t.id,
          text: t.textContent.trim(),
          style: t.getAttribute('style'),
          rect: t.getBoundingClientRect()
        }));

        return {
          toolbarRect: toolbar.getBoundingClientRect(),
          tools
        };
      })()`,
      returnByValue: true
    });
    console.log('Toolbar tools:', JSON.stringify(res, null, 2));
    ws.close();
  }

  run();
};
