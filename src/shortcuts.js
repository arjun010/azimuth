const actions = {
  resetFilters: {binding:'Alt+X',help:'To reset all filters, press'},
  activeFilters: {binding:'Alt+/',help:'To hear any active filters, press'},
  readChangeDescription: {binding:'Alt+-',help:'To hear the change description, press'},
  toggleDescriptionMode: {binding:'Alt+M',help:'To toggle the change description mode, press'}
};

const modifiers = {
  alt: ['altKey','Alt'],
  control: ['ctrlKey','Control'],
  meta: ['metaKey','Meta'],
  shift: ['shiftKey','Shift']
};

function parseBinding(binding, action) {
  if (typeof binding !== 'string') throw new TypeError('Invalid shortcut for '+action);
  const parts = binding.split('+').map(part=>part.trim().toLowerCase());
  const key = parts.pop();
  const keys = new Set(parts);
  const code = /^[a-z]$/.test(key) ? 'Key'+key.toUpperCase() :
    /^[0-9]$/.test(key) ? 'Digit'+key :
    key==='-' ? 'Minus' : key==='/' ? 'Slash' : undefined;
  if (!code || !keys.size || keys.size!==parts.length ||
      [...keys].some(name=>!Object.hasOwn(modifiers,name))) {
    throw new TypeError('Invalid shortcut for '+action+': '+binding);
  }

  const flags = Object.entries(modifiers).map(([name,[flag]])=>[flag,keys.has(name)]);
  const label = Object.entries(modifiers).filter(([name])=>keys.has(name))
    .map(([, [,title]])=>title).concat(key.toUpperCase()).join(' + ');
  return {code,flags,label};
}

export function compileShortcuts(options) {
  if (options===false) return [];
  if (!options || typeof options!=='object' || Array.isArray(options)) {
    throw new TypeError('Shortcuts must be an object or false.');
  }
  for (const action of Object.keys(options)) {
    if (!Object.hasOwn(actions,action)) throw new TypeError('Unknown shortcut action: '+action);
  }
  const used = new Set();
  return Object.entries(actions).flatMap(([action,{binding,help}])=>{
    const value = Object.hasOwn(options,action) ? options[action] : binding;
    if (value===false) return [];
    const shortcut = parseBinding(value,action);
    if (used.has(shortcut.label)) throw new TypeError('Duplicate shortcut: '+shortcut.label);
    used.add(shortcut.label);
    return [{action,help,...shortcut}];
  });
}

export function shortcutAction(bindings,event) {
  return bindings.find(({code,flags})=>
    event.code===code && flags.every(([flag,enabled])=>event[flag]===enabled))?.action;
}
