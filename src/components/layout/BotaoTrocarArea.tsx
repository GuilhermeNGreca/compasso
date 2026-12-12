'use client';

import { ActionIcon, Button, type ButtonProps } from '@mantine/core';
import { IconArrowsExchange } from '@tabler/icons-react';
import Link from 'next/link';

/** "Trocar área": com texto nas telas maiores, só o ícone nas bem estreitas. */
export function BotaoTrocarArea({
  variant = 'default',
  size = 'xs',
}: Pick<ButtonProps, 'variant' | 'size'>) {
  return (
    <>
      <Button
        component={Link}
        href="/escolher-area"
        variant={variant}
        size={size}
        leftSection={<IconArrowsExchange size={16} />}
        visibleFrom="xs"
      >
        Trocar área
      </Button>
      <ActionIcon
        component={Link}
        href="/escolher-area"
        variant={variant === 'subtle' ? 'subtle' : 'default'}
        hiddenFrom="xs"
        aria-label="Trocar área"
      >
        <IconArrowsExchange size={18} />
      </ActionIcon>
    </>
  );
}
