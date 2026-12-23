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
        const vp = document.getElementById('canvas-viewport');
        const root = document.getElementById('export-root');
        const grid = document.querySelector('.canvas-grid');

        function getInfo(el) {
          if (!el) return null;
          const cs = window.getComputedStyle(el);
          return {
            tag: el.tagName,
            id: el.id,
            className: el.className,
            inlineStyle: el.getAttribute('style'),
            computed: {
              transform: cs.transform,
              transformOrigin: cs.transformOrigin,
              overflow: cs.overflow,
              position: cs.position,
              width: cs.width,
              height: cs.height,
              backgroundColor: cs.backgroundColor,
              backgroundImage: cs.backgroundImage,
              backgroundSize: cs.backgroundSize,
              backgroundPosition: cs.backgroundPosition,
            },
            rect: el.getBoundingClientRect(),
            childCount: el.children.length,
            childrenTags: Array.from(el.children).map(c => ({
              tag: c.tagName,
              className: c.className,
              id: c.id,
              rect: c.getBoundingClientRect()
            }))
          };
        }

        return {
          viewport: getInfo(vp),
          exportRoot: getInfo(root),
          grid: getInfo(grid)
        };
      })()`,
      returnByValue: true
    });
    console.log('Canvas Details:', JSON.stringify(res, null, 2));
    ws.close();
  }

  run();
};
