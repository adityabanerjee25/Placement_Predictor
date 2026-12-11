// Motion reference: https://swapsmore.com — 3s wiggle, 50px / 1s reveals at 10% visibility.
export function observeLandingMotion(root) {
  if (!window.IntersectionObserver) return () => {}
  const observer = new window.IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      target.classList.toggle('motion-visible', isIntersecting)
      if (isIntersecting) target.classList.add('motion-entered')
    }
  }, { threshold: 0.1 })
  const targets = root.querySelectorAll('.hero, .intro, .step, .topics, .audience, .faq, .cta')
  targets.forEach((target) => observer.observe(target))
  const syncVisibility = () => root.classList.toggle('motion-hidden', document.hidden)
  syncVisibility()
  document.addEventListener('visibilitychange', syncVisibility)
  return () => {
    observer.disconnect()
    document.removeEventListener('visibilitychange', syncVisibility)
  }
}
