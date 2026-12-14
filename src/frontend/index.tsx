/**
 * Frontend entry point (manifest.yml -> resources.main).
 * UI Kit: only components from @forge/react can be rendered — no <div>, <span>, etc.
 */
import React from 'react';
import ForgeReconciler from '@forge/react';
import { App } from './App';

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
