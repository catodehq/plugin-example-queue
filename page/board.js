const element = (id) => document.getElementById(id);

let shownNumber;

/** Plays the animation of an element again. */
function animate(target) {
  target.classList.remove('called');
  void target.offsetWidth; // The browser only restarts the animation if it notices the change.
  target.classList.add('called');
}

function listItem({
  number,
  desk,
}) {
  const item = document.createElement('li');
  for (const text of [
    number,
    desk ?? '',
  ]) {
    const span = document.createElement('span');
    span.textContent = text;
    item.append(span);
  }
  return item;
}

// Catode calls this function when the page has loaded and whenever a value changes.
window.onChannelUpdate = ({ variables }) => {
  const {
    title,
    recentTitle,
    current,
    previous,
  } = variables;

  element('title').textContent = title;
  element('number').textContent = current?.number ?? '–';
  element('desk').textContent = current?.desk ?? '';
  element('recent-title').textContent = recentTitle;
  element('previous').replaceChildren(...previous.map(listItem));

  if (shownNumber !== undefined && current !== null && current.number !== shownNumber) {
    animate(element('number'));
  }
  shownNumber = current?.number ?? null;
};
