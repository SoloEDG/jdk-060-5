import React from 'react';
import { createRoot } from 'react-dom/client';
import { Workshop } from './app/Workshop';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing root node');

createRoot(root).render(<React.StrictMode><Workshop /></React.StrictMode>);
