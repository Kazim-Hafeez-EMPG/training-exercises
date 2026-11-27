// Filters the static cards in place. Without JS the form still submits as a GET
// and the page shows every car, so nothing breaks.
(() => {
  const form = document.getElementById('filter-form');
  const items = [...document.querySelectorAll('#card-grid > li')];
  const status = document.getElementById('result-count');
  const total = items.length;

  function readFilters() {
    const data = new FormData(form);
    return {
      q: (data.get('q') || '').trim().toLowerCase(),
      make: data.get('make') || '',
      body: data.get('body') || '',
      max: Number(data.get('max')) || 0,
      fuel: data.getAll('fuel'),
    };
  }

  function matches(li, f) {
    const d = li.dataset;
    const text = `${li.querySelector('.card__title').textContent} ${d.city}`.toLowerCase();
    return (!f.q || text.includes(f.q))
      && (!f.make || d.make === f.make)
      && (!f.body || d.body === f.body)
      && (!f.max || Number(d.price) <= f.max)
      && (f.fuel.length === 0 || f.fuel.includes(d.fuel));
  }

  function apply() {
    const f = readFilters();
    let shown = 0;
    for (const li of items) {
      const ok = matches(li, f);
      li.hidden = !ok;            // `hidden` also drops the card from Tab order and the a11y tree
      if (ok) shown++;
    }
    // role="status" on this element makes screen readers announce the change.
    status.textContent =
      shown === 0 ? 'No cars match these filters. Try clearing some.'
      : shown === total ? `Showing all ${total} cars`
      : `Showing ${shown} of ${total} cars`;

    // Keep the URL shareable: ?make=honda&fuel=petrol ...
    const params = new URLSearchParams(new FormData(form));
    for (const [k, v] of [...params]) if (!v) params.delete(k);
    const qs = params.toString();
    history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
  }

  // Restore filters from the URL on load (also covers the no-JS GET submit).
  const initial = new URLSearchParams(location.search);
  for (const el of form.elements) {
    if (!el.name || !initial.has(el.name)) continue;
    if (el.type === 'checkbox') el.checked = initial.getAll(el.name).includes(el.value);
    else el.value = initial.get(el.name);
  }
  if (initial.toString()) apply();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    apply();
  });

  // The reset event fires before the fields are cleared, so wait a tick.
  form.addEventListener('reset', () => setTimeout(apply));
})();
