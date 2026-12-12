'use client';

import { ActionIcon, Button } from '@mantine/core';
import { IconLogout } from '@tabler/icons-react';
import { sair } from '../usuarios.actions';

/** Botão "Sair". Em telas bem estreitas vira só o ícone, para caber no topo. */
export function BotaoSair({ compacto = false }: { compacto?: boolean }) {
  return (
    <form action={sair}>
      <Button
        type="submit"
        variant="subtle"
        color="gray"
        size={compacto ? 'compact-sm' : 'xs'}
        leftSection={<IconLogout size={16} />}
        visibleFrom="xs"
      >
        Sair
      </Button>
      <ActionIcon type="submit" variant="subtle" color="gray" hiddenFrom="xs" aria-label="Sair">
        <IconLogout size={18} />
      </ActionIcon>
    </form>
  );
}
