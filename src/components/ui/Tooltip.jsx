import * as RadixTooltip from '@radix-ui/react-tooltip';

export function TooltipProvider({ children }) {
  return (
    <RadixTooltip.Provider delayDuration={240} skipDelayDuration={120}>
      {children}
    </RadixTooltip.Provider>
  );
}

export function Tooltip({ content, children, side = 'top', align = 'center' }) {
  if (!content) return children;

  return (
    <RadixTooltip.Root>
      <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content
          side={side}
          align={align}
          sideOffset={6}
          className="vesper-tooltip-content"
          style={{
            zIndex: 1400,
            backgroundColor: '#111111',
            color: '#FFFFFF',
            fontSize: 11.5,
            fontWeight: 600,
            lineHeight: 1.35,
            padding: '6px 10px',
            borderRadius: 10,
            boxShadow: '0 8px 20px rgba(0, 0, 0, 0.18)',
            maxWidth: 230,
            pointerEvents: 'none',
            userSelect: 'none'
          }}
        >
          {content}
          <RadixTooltip.Arrow fill="#111111" width={8} height={4} />
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  );
}
