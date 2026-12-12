'use client';

import { Button } from '@mantine/core';
import { IconLogout } from '@tabler/icons-react';
import { sair } from '../usuarios.actions';

export function BotaoSair({ compacto = false }: { compacto?: boolean }) {
  return (
    <form action={sair}>
      <Button
        type="submit"
        variant="subtle"
        color="gray"
        size={compacto ? 'compact-sm' : 'xs'}
        leftSection={<IconLogout size={16} />}
      >
        Sair
      </Button>
    </form>
  );
}
