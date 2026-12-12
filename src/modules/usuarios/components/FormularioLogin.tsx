import { Button, PasswordInput, Stack, TextInput } from '@mantine/core';

/** Formulário de login (só visual por enquanto — funciona na Etapa 5). */
export function FormularioLogin() {
  return (
    <form>
      <Stack gap="md">
        <TextInput
          label="E-mail"
          type="email"
          placeholder="voce@exemplo.com"
          autoComplete="email"
          required
        />
        <PasswordInput label="Senha" autoComplete="current-password" required />
        <Button type="button" fullWidth>
          Entrar
        </Button>
      </Stack>
    </form>
  );
}
