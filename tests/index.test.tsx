import { fireEvent, render, waitFor } from '@testing-library/react';
import React from 'react';
import MutateObserver from '../src';

jest.mock('../src/useMutateObserver', () => {
  const origin = jest.requireActual('../src/useMutateObserver').default;
  return (...args) => {
    global.mutateTargetElement = args[0];
    return origin(...args);
  };
});

describe('MutateObserver', () => {
  beforeEach(() => {
    global.mutateTargetElement = null;
  });

  it('MutateObserver should support onMutate', async () => {
    const fn = jest.fn();
    const Demo: React.FC = () => {
      const [flag, setFlag] = React.useState<boolean>(true);
      return (
        <MutateObserver onMutate={fn}>
          <button
            className={flag ? 'aaa' : 'bbb'}
            onClick={() => setFlag(!flag)}
          >
            click
          </button>
        </MutateObserver>
      );
    };
    const { container, unmount } = render(<Demo />);

    // Simulate a click event
    fireEvent.click(container.querySelector('button')!);

    // Check if the callback was triggered
    if ('MutationObserver' in window) {
      await waitFor(() => {
        expect(fn).toHaveBeenCalled();
      });
    } else {
      expect(fn).not.toHaveBeenCalled();
    }
    unmount();
  });

  it('MutateObserver should work without errors in React.StrictMode', () => {
    const fn = jest.fn();
    const buttonRef = React.createRef<HTMLButtonElement>();

    // Mock console.error to ensure no warnings are logged
    const warnSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const Demo = React.forwardRef<
      HTMLButtonElement,
      React.HTMLAttributes<HTMLButtonElement>
    >((props, ref) => {
      const [flag, setFlag] = React.useState<boolean>(true);
      return (
        <React.StrictMode>
          <MutateObserver onMutate={fn}>
            <button
              {...props}
              ref={ref}
              className={flag ? 'aaa' : 'bbb'}
              onClick={() => setFlag(!flag)}
            >
              click
            </button>
          </MutateObserver>
        </React.StrictMode>
      );
    });

    const { container } = render(<Demo ref={buttonRef} />);

    // Simulate a click event
    fireEvent.click(container.querySelector('button')!);

    // Ensure no warnings were logged
    expect(warnSpy).not.toHaveBeenCalled();

    // Restore original console.error
    warnSpy.mockRestore();
  });

  it('should support nativeElement', () => {
    const Demo = React.forwardRef<
      {
        nativeElement: HTMLElement;
      },
      object
    >((props, ref) => {
      const eleRef = React.useRef<HTMLDivElement>(null);
      React.useImperativeHandle(ref, () => ({
        nativeElement: eleRef.current,
      }));
      return <div ref={eleRef} className="bamboo" />;
    });

    const onMutate = jest.fn();

    const { container } = render(
      <MutateObserver onMutate={onMutate}>
        <Demo />
      </MutateObserver>,
    );

    expect(global.mutateTargetElement).toBe(container.querySelector('.bamboo'));
  });

  it('should update observed target when child element changes or unmounts', async () => {
    const fn = jest.fn();
    const { container, rerender } = render(
      <MutateObserver onMutate={fn}>
        <div className="first" />
      </MutateObserver>,
    );

    const firstEl = container.querySelector('.first');
    expect(global.mutateTargetElement).toBe(firstEl);

    // Replace with a different element while canRef stays true
    rerender(
      <MutateObserver onMutate={fn}>
        <span className="second" />
      </MutateObserver>,
    );

    const secondEl = container.querySelector('.second');
    expect(global.mutateTargetElement).toBe(secondEl);

    rerender(
      <MutateObserver onMutate={fn}>
        <span className="second-updated" />
      </MutateObserver>,
    );

    if ('MutationObserver' in window) {
      await waitFor(() => {
        expect(fn).toHaveBeenCalled();
      });
    }

    // Replace with a non-ref child: should clear observed target
    rerender(<MutateObserver onMutate={fn}>plain text</MutateObserver>);
    expect(global.mutateTargetElement).toBeNull();
  });
});
