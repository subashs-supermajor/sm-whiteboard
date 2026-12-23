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
        const all = Array.from(document.querySelectorAll('button, a, input'));
        const continueBtn = all.find(b => b.textContent.includes('Continue'));
        if (!continueBtn) return { found: false };
        const rect = continueBtn.getBoundingClientRect();
        return {
          found: true,
          text: continueBtn.textContent.trim(),
          className: continueBtn.className,
          rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
        };
      })()`,
      returnByValue: true
    });
    console.log('Continue button:', JSON.stringify(res, null, 2));
    ws.close();
  }

  run();
};
