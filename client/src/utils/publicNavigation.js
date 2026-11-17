function scrollToSection(hash) {
  const element = document.getElementById(hash);
  if (!element) return;

  element.scrollIntoView({ behavior: 'smooth' });
  window.history.replaceState(null, '', `/#${hash}`);
}

export function navigateToPublicLink(navigate, location, path) {
  if (path.includes('#')) {
    const [, hash] = path.split('#');
    if (location.pathname === '/') {
      scrollToSection(hash);
      return;
    }

    navigate(path);
    return;
  }

  navigate(path);
}
