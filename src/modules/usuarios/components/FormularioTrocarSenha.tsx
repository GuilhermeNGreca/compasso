'use client';

import { Alert, Button, PasswordInput, Stack } from '@mantine/core';
import { IconAlertCircle } from '@tabler/icons-react';
import { useActionState } from 'react';
import { trocarSenha, type EstadoFormulario } from '../usuarios.actions';

const estadoInicial: EstadoFormulario = { erro: null };

export function FormularioTrocarSenha() {
  const [estado, acao, enviando] = useActionState(trocarSenha, estadoInicial);

  return (
    <form action={acao}>
      <Stack gap="md">
        {estado.erro && (
          <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
            {estado.erro}
          </Alert>
        )}
        <PasswordInput
          name="senhaAtual"
          label="Senha provisória"
          description="A senha que a escola enviou para você"
          autoComplete="current-password"
          required
        />
        <PasswordInput
          name="novaSenha"
          label="Nova senha"
          description="Pelo menos 8 caracteres"
          autoComplete="new-password"
          minLength={8}
          required
        />
        <PasswordInput
          name="confirmacao"
          label="Repita a nova senha"
          autoComplete="new-password"
          required
        />
        <Button type="submit" fullWidth loading={enviando}>
          Salvar nova senha
        </Button>
      </Stack>
    </form>
  );
}
