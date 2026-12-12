'use client';

import { notifications } from '@mantine/notifications';
import { useEffect } from 'react';
import type { EstadoAcao } from '@/lib/acoes';

/** Mostra uma notificação (verde ou vermelha) quando uma ação termina. */
export function useAvisoDoResultado(estado: EstadoAcao) {
  useEffect(() => {
    if (estado.erro) notifications.show({ color: 'red', message: estado.erro });
    if (estado.sucesso) notifications.show({ color: 'green', message: estado.sucesso });
  }, [estado]);
}
