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
        const workspace = document.querySelector('.DesktopWorkspace');
        if (!workspace) return { found: false };

        // List direct children of DesktopWorkspace
        const children = Array.from(workspace.children).map(c => ({
          tag: c.tagName,
          className: c.className,
          id: c.id,
          style: c.getAttribute('style'),
          rect: c.getBoundingClientRect()
        }));
        return children;
      })()`,
      returnByValue: true
    });
    console.log('DesktopWorkspace children:', JSON.stringify(res, null, 2));
    ws.close();
  }

  run();
};
