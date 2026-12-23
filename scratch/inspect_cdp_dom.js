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
        const span = all.find(el => el.children.length === 0 && el.textContent.includes('Mood Board'));
        if (!span) return { found: false };

        let curr = span;
        const parents = [];
        while (curr && parents.length < 10) {
          const rect = curr.getBoundingClientRect();
          parents.push({
            tagName: curr.tagName,
            className: curr.className,
            id: curr.id,
            role: curr.getAttribute('role'),
            rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
            dataset: Object.assign({}, curr.dataset)
          });
          curr = curr.parentElement;
        }
        return parents;
      })()`,
      returnByValue: true
    });
    console.log('Parents:', JSON.stringify(res, null, 2));
    ws.close();
  }

  run();
};
