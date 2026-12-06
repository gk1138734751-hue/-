(() => {
  const ambient = document.querySelector('.ambient');
  const frame = document.createElement('iframe');
  frame.className = 'source-scene';
  frame.title = '黑水银流体背景';
  frame.setAttribute('aria-hidden','true');
  frame.tabIndex = -1;
  frame.src = 'vendor/metaballs/offline.html';
  window.addEventListener('message', event => {
    const localOrigin = location.protocol === 'file:' && event.origin === 'null';
    if (event.source !== frame.contentWindow || (!localOrigin && event.origin !== location.origin)) return;
    if (event.data === 'portfolio-metaballs-ready') {
      document.body.classList.add('native-scene');
    } else if (event.data === 'portfolio-metaballs-lost') {
      document.body.classList.remove('native-scene');
    }
  });
  if (!reducesMotion.matches) ambient.append(frame);
  reducesMotion.addEventListener('change', () => {
    if (reducesMotion.matches) {
      document.body.classList.remove('native-scene');
      frame.remove();
    } else {
      ambient.append(frame);
    }
  });
})();


