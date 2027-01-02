// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OptionsForm } from './OptionsForm';

describe('OptionsForm', () => {
  it('says which version this is', () => {
    render(
      <OptionsForm
        grid="off"
        onGrid={() => {}}
        speed={1}
        onSpeed={() => {}}
        preview={null}
      />,
    );

    expect(screen.getByText(/^Version \d+\.\d+\.\d+$/)).toBeInTheDocument();
  });
});
