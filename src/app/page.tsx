import { Button, Container, Stack, Text, Title } from '@mantine/core';

export default function PaginaInicial() {
  return (
    <Container size="sm" py="xl">
      <Stack gap="md">
        <Title order={1}>Compasso</Title>
        <Text c="dimmed">Tema do Mantine carregado.</Text>
        <Button w="fit-content">Botão de teste</Button>
      </Stack>
    </Container>
  );
}
