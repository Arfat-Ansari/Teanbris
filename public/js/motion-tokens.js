// Teanbris Studio — Motion tokens (single source of truth)
// Spec: durations, eases, distances, staggers. Do not invent values inline.
window.TEANBRIS_MOTION = (function () {
  return {
    DUR: {
      micro: 0.18,
      fast: 0.32,
      base: 0.55,
      slow: 0.9,
      cine: 1.4
    },
    EASE: {
      out: 'power3.out',
      inOut: 'power2.inOut',
      expo: 'expo.out',
      snap: 'back.out(1.4)',
      linear: 'none'
    },
    DIST: {
      sm: 12,
      md: 24,
      lg: 64
    },
    STAGGER: {
      tight: 0.05,
      base: 0.09,
      loose: 0.14
    },
    ST_START: 'top 85%'
  };
})();
