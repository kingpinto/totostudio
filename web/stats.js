/* Official draw snapshots are descriptive and independent of the legacy benchmark. */
(() => {
 const el = id => document.getElementById(id);
 let stats = {};
 const display = () => {
  const key = el('stats-game').value, row = stats[key];
  el('stats-content').hidden = !row?.available;
  if (!row?.available) { el('stats-status').textContent = row?.message || 'Official snapshot unavailable.'; return; }
  el('stats-status').textContent = `${row.count} draws · ${row.first} to ${row.latest} · Snapshot, not live`;
  el('stats-latest').textContent = row.latest;
  el('stats-balls').innerHTML = row.latest_numbers.map(n => `<span class="ball">${String(n).padStart(2,'0')}</span>`).join('');
  el('stats-source').href = row.provenance.source_url;
  el('stats-source').textContent = row.provenance.source_name;
  el('stats-retrieved').textContent = row.provenance.retrieved_at;
  el('stats-coverage').textContent = row.provenance.coverage_note || '';
  const max = Math.max(1, ...row.frequencies.map(n => n.count));
  el('stats-frequency').innerHTML = row.frequencies.map(n => `<div class="cell" style="background:rgba(37,77,63,${.025+.14*n.count/max})"><b>${String(n.number).padStart(2,'0')}</b><small>${n.count} draws</small></div>`).join('');
 };
 el('stats-game').onchange = display;
 fetch('/api/stats').then(r => { if (!r.ok) throw Error('Official snapshot unavailable'); return r.json(); }).then(data => {stats=data;display();}).catch(() => {el('stats-status').textContent='Could not load the official snapshot. The historical experiment below is separate.';});
})();
