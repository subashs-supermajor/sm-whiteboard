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
        const modal = document.querySelector('.modal, .dialog, [role="dialog"], .TemplateModal, .ChooseTemplateModal, .TemplatePicker') ||
                      Array.from(document.querySelectorAll('div')).find(d => d.textContent.includes('Choose a template') && d.children.length > 2);
        if (!modal) return { found: false };
        const buttons = Array.from(modal.querySelectorAll('button')).map(b => ({
          text: b.textContent.trim(),
          className: b.className,
          rect: b.getBoundingClientRect()
        }));
        return {
          found: true,
          className: modal.className,
          rect: modal.getBoundingClientRect(),
          buttons
        };
      })()`,
      returnByValue: true
    });
    console.log('Template dialog:', JSON.stringify(res, null, 2));
    ws.close();
  }

  run();
};
