// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';
import { createAppStore } from '../store/store';
import { App } from './App';

describe('App', () => {
  it('shows the title', () => {
    render(
      <Provider store={createAppStore()}>
        <App />
      </Provider>,
    );

    expect(screen.getByRole('heading', { name: 'Healing Simulator' })).toBeInTheDocument();
  });
});
