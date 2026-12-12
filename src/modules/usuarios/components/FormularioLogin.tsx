'use client';

import { Alert, Button, PasswordInput, Stack, TextInput } from '@mantine/core';
import { IconAlertCircle } from '@tabler/icons-react';
import { useActionState } from 'react';
import { entrar, type EstadoFormulario } from '../usuarios.actions';

const estadoInicial: EstadoFormulario = { erro: null };

export function FormularioLogin() {
  const [estado, acao, enviando] = useActionState(entrar, estadoInicial);

  return (
    <form action={acao}>
      <Stack gap="md">
        {estado.erro && (
          <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
            {estado.erro}
          </Alert>
        )}
        <TextInput
          name="email"
          label="E-mail"
          type="email"
          placeholder="voce@exemplo.com"
          autoComplete="email"
          required
        />
        <PasswordInput name="senha" label="Senha" autoComplete="current-password" required />
        <Button type="submit" fullWidth loading={enviando}>
          Entrar
        </Button>
      </Stack>
    </form>
  );
}
