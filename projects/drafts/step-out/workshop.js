(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const yard = DECK.yard;
  const adopted = { size: false, height: false };
  let sketch = DECK.model(yard.initialDepth);
  let frame = 0;
  let demoFinished = false;
  let drag = null;
  const watchers = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
  const sizeText = () => sketch.width.toFixed(1) + ' × ' + sketch.depth.toFixed(1) + ' m';
  const heightText = () => sketch.drop.toFixed(2) + ' m';

  function applyDepth(wanted) {
    const depth = DECK.snap(wanted);
    if (depth === sketch.depth) return;
    sketch = DECK.model(depth);
    byId('live-deck').innerHTML = SCENE.deck(sketch);
    byId('size').textContent = sizeText();
    byId('distance').textContent = depth.toFixed(1) + ' m';
    byId('height').textContent = heightText();
    byId('steps').textContent = sketch.steps + ' steps';
    byId('rail').textContent = sketch.rail ? 'Rail shown' : 'No rail shown';
    byId('sun').textContent = sketch.sunny + '% sun · ' + (100 - sketch.sunny) + '% shade';
    byId('sun-disc').style.setProperty('--sun',sketch.sunny + '%');
    byId('depth').value = depth;
    byId('depth').setAttribute('aria-valuetext', depth.toFixed(1) + ' metres');
    byId('grip').setAttribute('aria-valuenow', String(depth));
    byId('grip').setAttribute('aria-valuetext', depth.toFixed(1) + ' metres from the house');
    byId('model-title').textContent = 'A timber deck ' + depth.toFixed(1) + ' metres out, ' + sketch.steps + ' steps to the lawn, ' + (sketch.rail ? 'with rails.' : 'without rails shown.');
    positionGrip();
    byId('use-size').textContent = 'Use sketch size: ' + sizeText();
    byId('use-height').textContent = 'Use sketch estimate: ' + heightText();
    if (adopted.size) byId('size-input').value = sizeText();
    if (adopted.height) byId('height-input').value = heightText();
  }

  function positionGrip() {
    const [x,y] = SCENE.grip(sketch);
    const view = SCENE.view;
    byId('grip-anchor').style.left = ((x - view.x) / view.width * 100) + '%';
    byId('grip-anchor').style.top = ((y - view.y) / view.height * 100) + '%';
  }

  // One uninterrupted out-and-back. No loop, persistence or animation at rest.
  function stopShow() {
    if (demoFinished) return;
    demoFinished = true;
    cancelAnimationFrame(frame);
    for (const event of watchers) window.removeEventListener(event, stopShow, true);
  }
  function playShow() {
    if (calm.matches || document.hidden) return stopShow();
    const start = performance.now();
    function draw(now) {
      if (demoFinished) return;
      const time = now - start;
      if (time >= 3150) {
        applyDepth(yard.initialDepth);
        return stopShow();
      }
      const t = Math.max(0,Math.min(1,(time - 650) / 2350));
      const phase = (1 - Math.cos(t * 2 * Math.PI)) / 2;
      applyDepth(yard.initialDepth + 1.5 * phase);
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  }
  for (const event of watchers) window.addEventListener(event,stopShow,{capture:true,passive:true});
  calm.addEventListener('change',() => { if (calm.matches) stopShow(); });
  document.addEventListener('visibilitychange',() => { if (document.hidden) stopShow(); });
  byId('depth').addEventListener('input',e => { stopShow(); applyDepth(Number(e.target.value)); });

  byId('grip').addEventListener('pointerdown',e => {
    if (drag || e.button !== 0) return;
    e.preventDefault();
    byId('grip').focus({preventScroll:true});
    drag = { id:e.pointerId, x:e.clientX, y:e.clientY, depth:sketch.depth };
    byId('grip').setPointerCapture(e.pointerId);
  });
  byId('grip').addEventListener('pointermove',e => {
    if (!drag || drag.id !== e.pointerId) return;
    const scale = byId('model-picture').getBoundingClientRect().width / SCENE.view.width;
    const du = (e.clientX - drag.x) / scale;
    const dv = (e.clientY - drag.y) / scale;
    // Project the pointer onto the same screen-space axis as the moving edge.
    const along = (du * 35 + dv * 23) / (35 * 35 + 23 * 23);
    applyDepth(drag.depth + along);
  });
  function release(e) {
    if (drag && drag.id === e.pointerId) drag = null;
  }
  byId('grip').addEventListener('pointerup',release);
  byId('grip').addEventListener('pointercancel',release);
  byId('grip').addEventListener('lostpointercapture',release);
  byId('grip').addEventListener('keydown',e => {
    const keys = {
      ArrowRight:sketch.depth + yard.depthStep,
      ArrowUp:sketch.depth + yard.depthStep,
      ArrowLeft:sketch.depth - yard.depthStep,
      ArrowDown:sketch.depth - yard.depthStep,
      Home:yard.depthMin,
      End:yard.depthMax,
      PageUp:sketch.depth + .5,
      PageDown:sketch.depth - .5
    };
    if (!Object.prototype.hasOwnProperty.call(keys,e.key)) return;
    e.preventDefault();
    applyDepth(keys[e.key]);
  });

  // Blank is a real state. Trying the sketch alone does not disclose a site fact.
  function addQuestions() {
    for (const field of DECK.questions) {
      const group = document.createElement('div');
      const label = document.createElement('label');
      const select = document.createElement('select');
      label.htmlFor = field.id;
      label.textContent = field.label;
      select.id = field.id;
      select.add(new Option('Not said yet',''));
      for (const choice of field.options) select.add(new Option(choice,choice));
      select.addEventListener('change',compose);
      group.className = 'field';
      group.append(label,select);
      byId('site-questions').append(group);
    }
  }
  function compose() {
    const lines = ['Hi, could you give me a rough price for a deck or let me know if a site visit would help?'];
    const omissions = [];
    const size = byId('size-input').value.trim();
    const height = byId('height-input').value.trim();
    if (size) lines.push((adopted.size ? 'Size I’d like (from sketch): ' : 'Deck size: ') + size);
    else omissions.push('deck size');
    if (height) lines.push((adopted.height ? 'Far-edge height in the sketch (not measured on site): ' : 'Far-edge height: ') + height);
    else omissions.push('far-edge height');
    for (const field of DECK.questions) {
      const value = byId(field.id).value;
      if (value) lines.push(field.label + ': ' + value);
      else omissions.push(field.missing);
    }
    if (omissions.length) lines.push('Not said yet: ' + omissions.join(', ') + '.');
    const body = lines.join('\n');
    byId('letter').textContent = body;
    byId('mail').href = 'mailto:?subject=' + encodeURIComponent('Deck enquiry') + '&body=' + encodeURIComponent(body);
    byId('sms').href = 'sms:?body=' + encodeURIComponent(body);
    byId('feedback').textContent = 'Choose a recipient in your own mail or messaging app.';
  }
  for (const field of ['size','height']) {
    byId('use-' + field).addEventListener('click',() => {
      adopted[field] = true;
      byId(field + '-input').value = field === 'size' ? sizeText() : heightText();
      compose();
    });
    byId(field + '-input').addEventListener('input',() => {
      adopted[field] = false;
      compose();
    });
  }
  let returnY = 0;
  byId('open-note').addEventListener('click',() => {
    stopShow();
    returnY = window.scrollY;
    compose();
    byId('workshop').hidden = true;
    byId('enquiry').hidden = false;
    window.scrollTo(0,0);
    byId('note-heading').focus({preventScroll:true});
  });
  byId('back').addEventListener('click',() => {
    byId('enquiry').hidden = true;
    byId('workshop').hidden = false;
    window.scrollTo(0,returnY);
    byId('open-note').focus({preventScroll:true});
  });
  byId('copy').addEventListener('click',async () => {
    try {
      await navigator.clipboard.writeText(byId('letter').textContent);
      byId('feedback').textContent = 'Message copied.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(byId('letter'));
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      let copied = false;
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
      byId('feedback').textContent = copied ? 'Message copied.' : 'Message selected. Choose Copy in your device’s menu.';
    }
  });

  addQuestions();
  positionGrip();
  playShow();
})();
