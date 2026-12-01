import 'normalize.css/normalize.css';
import React from 'react';
import { render } from 'react-dom';
import configureStore from '@/redux/store/store';
import '@/styles/style.scss';
import App from './App';

const { store, persistor } = configureStore();
const root = document.getElementById('app');

render(<App store={store} persistor={persistor} />, root);
