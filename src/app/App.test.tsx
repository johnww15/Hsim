// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('shows the title', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Healing Simulator' })).toBeInTheDocument();
    expect(screen.getByText('Keep your group alive!')).toBeInTheDocument();
    expect(screen.getByText(/^v\d+\.\d+\.\d+$/)).toBeInTheDocument();
  });
});
