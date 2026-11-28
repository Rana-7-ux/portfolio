(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Footer year and reading progress.
  const year = $('#currentYear');
  if (year) year.textContent = String(new Date().getFullYear());
  const progress = $('#scrollProgress');
  const updateProgress = () => {
    if (!progress) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const percent = max > 0 ? (window.scrollY / max) * 100 : 0;
    progress.style.width = `${Math.min(100, Math.max(0, percent))}%`;
  };
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress);
  updateProgress();

  // Mobile navigation.
  const menuToggle = $('#menuToggle');
  const nav = $('#primaryNav');
  const closeNav = () => {
    if (!menuToggle || !nav) return;
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
    nav.classList.remove('is-open');
  };
  menuToggle?.addEventListener('click', () => {
    const open = menuToggle.getAttribute('aria-expanded') !== 'true';
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    nav?.classList.toggle('is-open', open);
  });
  $$('#primaryNav a').forEach(link => link.addEventListener('click', closeNav));
  document.addEventListener('click', event => {
    if (nav?.classList.contains('is-open') && !nav.contains(event.target) && !menuToggle?.contains(event.target)) closeNav();
  });

  // Typing effect. Keep a readable static phrase when reduced motion is preferred.
  const typedRole = $('#typedRole');
  const roles = ['responsive web experiences', 'full-stack applications', 'interfaces people enjoy using'];
  if (typedRole && !reduceMotion) {
    let roleIndex = 0;
    let charIndex = roles[0].length;
    let deleting = true;
    typedRole.textContent = roles[0];
    const typeNext = () => {
      const current = roles[roleIndex];
      if (deleting) {
        charIndex--;
        typedRole.textContent = current.slice(0, Math.max(0, charIndex));
        if (charIndex <= 0) {
          deleting = false;
          roleIndex = (roleIndex + 1) % roles.length;
          window.setTimeout(typeNext, 350);
          return;
        }
        window.setTimeout(typeNext, 38);
      } else {
        const next = roles[roleIndex];
        charIndex++;
        typedRole.textContent = next.slice(0, charIndex);
        if (charIndex >= next.length) {
          deleting = true;
          window.setTimeout(typeNext, 1500);
          return;
        }
        window.setTimeout(typeNext, 62);
      }
    };
    window.setTimeout(typeNext, 1500);
  }

  // Scroll reveal and animated skill bars.
  const revealItems = $$('.reveal');
  const skillBars = $$('.skill-track span');
  const animateSkills = () => skillBars.forEach(bar => {
    const level = Number(bar.dataset.level);
    if (Number.isFinite(level)) bar.style.width = `${Math.min(100, Math.max(0, level))}%`;
  });
  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    revealItems.forEach(item => revealObserver.observe(item));
    const skillsSection = $('#skills');
    if (skillsSection) {
      const skillsObserver = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          animateSkills();
          skillsObserver.disconnect();
        }
      }, { threshold: 0.2 });
      skillsObserver.observe(skillsSection);
    }
  } else {
    revealItems.forEach(item => item.classList.add('is-visible'));
    animateSkills();
  }

  // Shared, accessible modal helpers.
  let activeModal = null;
  let previousFocus = null;
  const openModal = modal => {
    if (!modal) return;
    previousFocus = document.activeElement;
    activeModal = modal;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    $('.modal-close', modal)?.focus();
  };
  const closeModal = modal => {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (activeModal === modal) activeModal = null;
    if (!activeModal) document.body.classList.remove('modal-open');
    if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
  };
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && activeModal) closeModal(activeModal);
  });

  // Project details modal.
  const projectModal = $('#projectModal');
  $$('[data-open-project]').forEach(button => button.addEventListener('click', () => openModal(projectModal)));
  $$('[data-close-project]').forEach(button => button.addEventListener('click', () => closeModal(projectModal)));

  // Certificate viewer with next/previous navigation.
  const certModal = $('#certModal');
  const certPreview = $('#certPreview');
  const certTitle = $('#certModalTitle');
  const openCertFile = $('#openCertFile');
  const certButtons = $$('.cert-item[data-cert]');
  let currentCertIndex = 0;
  const showCertificate = index => {
    if (!certButtons.length || !certPreview || !certTitle || !openCertFile) return;
    currentCertIndex = (index + certButtons.length) % certButtons.length;
    const button = certButtons[currentCertIndex];
    const file = button.dataset.cert;
    certPreview.src = file;
    certPreview.alt = button.dataset.title || 'Certificate preview';
    certTitle.textContent = button.dataset.title || 'Certificate';
    openCertFile.href = file;
  };
  certButtons.forEach((button, index) => button.addEventListener('click', () => {
    showCertificate(index);
    openModal(certModal);
  }));
  $('#prevCert')?.addEventListener('click', () => showCertificate(currentCertIndex - 1));
  $('#nextCert')?.addEventListener('click', () => showCertificate(currentCertIndex + 1));
  $$('[data-close-cert]').forEach(button => button.addEventListener('click', () => closeModal(certModal)));
  document.addEventListener('keydown', event => {
    if (activeModal !== certModal) return;
    if (event.key === 'ArrowLeft') showCertificate(currentCertIndex - 1);
    if (event.key === 'ArrowRight') showCertificate(currentCertIndex + 1);
  });

  // Highlight the navigation item for the section currently in view.
  if ('IntersectionObserver' in window) {
    const sectionLinks = $$('#primaryNav a[href^="#"]');
    const linkById = new Map(sectionLinks.map(link => [link.getAttribute('href').slice(1), link]));
    const navObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        sectionLinks.forEach(link => link.classList.remove('active'));
        linkById.get(entry.target.id)?.classList.add('active');
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    $$('main section[id]').forEach(section => navObserver.observe(section));
  }
})();
