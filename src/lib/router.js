const routes = {};

export function registerRoute(hash, renderFn) {
  routes[hash] = renderFn;
}

export function navigate(hash) {
  window.location.hash = hash;
}

export function initRouter() {
  const route = () => {
    const hash = window.location.hash || "#/";
    const renderFn = routes[hash] || routes["#/"];
    if (renderFn) renderFn();
  };
  window.addEventListener("hashchange", route);
  route();
}
