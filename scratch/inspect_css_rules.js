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
        // Inspect style sheets for element-specific classes: .Note, .Column, .Link, .Task, .Line, .Image, .ContextToolbar, .Selection
        const styleRules = [];
        for (const sheet of Array.from(document.styleSheets)) {
          try {
            for (const rule of Array.from(sheet.cssRules || [])) {
              const sel = rule.selectorText || '';
              if (
                sel.includes('Note') ||
                sel.includes('Column') ||
                sel.includes('Line') ||
                sel.includes('Link') ||
                sel.includes('Task') ||
                sel.includes('Todo') ||
                sel.includes('Toolbar') ||
                sel.includes('color-swatch') ||
                sel.includes('context-menu') ||
                sel.includes('Connector') ||
                sel.includes('CanvasElement')
              ) {
                styleRules.push({
                  selector: sel,
                  cssText: rule.cssText.slice(0, 300)
                });
              }
            }
          } catch (e) {}
        }
        return {
          totalMatchedRules: styleRules.length,
          sample: styleRules.slice(0, 50)
        };
      })()`,
      returnByValue: true
    });
    console.log('CSS Rules inspection:', JSON.stringify(res, null, 2));
    ws.close();
  }

  run();
};
