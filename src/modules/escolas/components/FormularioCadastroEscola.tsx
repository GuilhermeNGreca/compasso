'use client';

import { Alert, Button, PasswordInput, Stack, TextInput } from '@mantine/core';
import { IconAlertCircle } from '@tabler/icons-react';
import { useActionState } from 'react';
import type { EstadoFormulario } from '@/modules/usuarios/usuarios.actions';
import { cadastrar } from '../escolas.actions';

const estadoInicial: EstadoFormulario = { erro: null };

export function FormularioCadastroEscola() {
  const [estado, acao, enviando] = useActionState(cadastrar, estadoInicial);

  return (
    <form action={acao}>
      <Stack gap="md">
        {estado.erro && (
          <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
            {estado.erro}
          </Alert>
        )}
        <TextInput
          name="nomeEscola"
          label="Nome da escola"
          placeholder="Ex.: Escola Ginga"
          required
        />
        <TextInput
          name="nomeDono"
          label="Seu nome"
          placeholder="Nome de quem é dono da escola"
          autoComplete="name"
          required
        />
        <TextInput
          name="email"
          label="E-mail"
          type="email"
          placeholder="voce@exemplo.com"
          autoComplete="email"
          required
        />
        <PasswordInput
          name="senha"
          label="Senha"
          description="Pelo menos 8 caracteres"
          autoComplete="new-password"
          minLength={8}
          required
        />
        <Button type="submit" fullWidth loading={enviando}>
          Cadastrar escola
        </Button>
      </Stack>
    </form>
  );
}
