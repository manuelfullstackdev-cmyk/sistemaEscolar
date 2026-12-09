/* Global declarations for the Bootstrap 5 bundle (loaded before the app). */

declare const bootstrap: {
  Modal: any;
  Offcanvas: any;
  Toast: any;
  Tooltip: any;
  Dropdown: any;
  Collapse: any;
};

interface Window {
  bootstrap?: typeof bootstrap;
}

/* Generado por build/templates.mjs: nombre de plantilla -> HTML fuente. */
declare namespace AC {
  const Templates: Record<string, string>;
}
