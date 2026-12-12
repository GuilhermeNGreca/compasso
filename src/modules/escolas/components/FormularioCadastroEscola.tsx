import { Button, PasswordInput, Stack, TextInput } from '@mantine/core';

/** Formulário de cadastro da escola (só visual por enquanto — funciona na Etapa 5). */
export function FormularioCadastroEscola() {
  return (
    <form>
      <Stack gap="md">
        <TextInput label="Nome da escola" placeholder="Ex.: Escola Ginga" required />
        <TextInput
          label="Seu nome"
          placeholder="Nome de quem é dono da escola"
          autoComplete="name"
          required
        />
        <TextInput
          label="E-mail"
          type="email"
          placeholder="voce@exemplo.com"
          autoComplete="email"
          required
        />
        <PasswordInput
          label="Senha"
          description="Pelo menos 8 caracteres"
          autoComplete="new-password"
          required
        />
        <Button type="button" fullWidth>
          Cadastrar escola
        </Button>
      </Stack>
    </form>
  );
}
