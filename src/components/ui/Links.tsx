'use client';

// O Link do Next não pode ser passado como propriedade a partir de uma página do servidor.
// Estes dois componentes fazem essa ligação do lado do navegador.
import { Anchor, Button, type AnchorProps, type ButtonProps } from '@mantine/core';
import Link from 'next/link';
import type { ReactNode } from 'react';

type ComHref = { href: string; children: ReactNode };

/** Botão do Mantine que navega para outra página. */
export function BotaoLink({ href, children, ...props }: ButtonProps & ComHref) {
  return (
    <Button component={Link} href={href} {...props}>
      {children}
    </Button>
  );
}

/** Texto em forma de link, com o estilo do Mantine. */
export function TextoLink({ href, children, ...props }: AnchorProps & ComHref) {
  return (
    <Anchor component={Link} href={href} {...props}>
      {children}
    </Anchor>
  );
}
