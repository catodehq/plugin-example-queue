const element = (id) => document.getElementById(id);

// The page of a layer can read the state. It receives a message when it has loaded and after every change.
// `state` contains the slices that the plugin lists in `slices`.
window.addEventListener(
  'message',
  (event) => {
    if (event.source !== window.parent) {
      return;
    }
    const {
      variables,
      state,
    } = event.data;
    const [call] = state.queue.calls;

    element('banner').hidden = call === undefined;
    if (call !== undefined) {
      element('title').textContent = variables.title;
      element('number').textContent = call.number;
      element('desk').textContent = state.desks[call.desk]?.title ?? '';
    }
  },
);
