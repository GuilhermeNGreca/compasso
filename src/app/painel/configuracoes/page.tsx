import { Stack, Tabs, TabsList, TabsPanel, TabsTab, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { exigirPapel } from '@/lib/auth/sessao';
import { FormularioDadosEscola } from '@/modules/escolas/components/FormularioDadosEscola';
import { FormularioRegras } from '@/modules/escolas/components/FormularioRegras';
import { buscarEscola, buscarRegrasDaEscola } from '@/modules/escolas/escolas.service';
import { ListaProfessores } from '@/modules/professores/components/ListaProfessores';
import { listarProfessores, resumoIndependentes } from '@/modules/professores/professores.service';
import { ListaModalidades } from '@/modules/turmas/components/ListaModalidades';
import { listarModalidadesComNiveis } from '@/modules/turmas/turmas.service';

export const metadata: Metadata = { title: 'Configurações' };

export default async function PaginaConfiguracoes() {
  const { escola: escolaAtual } = await exigirPapel(['DONO', 'GESTOR']);
  const [escola, regras, modalidades, professores, independentes] = await Promise.all([
    buscarEscola(escolaAtual.id),
    buscarRegrasDaEscola(escolaAtual.id),
    listarModalidadesComNiveis(escolaAtual.id),
    listarProfessores(escolaAtual.id),
    resumoIndependentes(escolaAtual.id),
  ]);

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Configurações</Title>
        <Text c="dimmed">Dados da escola, modalidades, regras de cobrança e professores.</Text>
      </div>

      <Tabs defaultValue="escola" keepMountedMode="display-none">
        <TabsList mb="lg">
          <TabsTab value="escola">Escola</TabsTab>
          <TabsTab value="modalidades">Modalidades</TabsTab>
          <TabsTab value="regras">Regras</TabsTab>
          <TabsTab value="professores">Professores</TabsTab>
        </TabsList>

        <TabsPanel value="escola">{escola && <FormularioDadosEscola escola={escola} />}</TabsPanel>
        <TabsPanel value="modalidades">
          <ListaModalidades modalidades={modalidades} />
        </TabsPanel>
        <TabsPanel value="regras">
          {regras ? (
            <FormularioRegras regras={regras} />
          ) : (
            <Text c="dimmed">As regras da escola ainda não foram criadas.</Text>
          )}
        </TabsPanel>
        <TabsPanel value="professores">
          <ListaProfessores professores={professores} independentes={independentes} />
        </TabsPanel>
      </Tabs>
    </Stack>
  );
}
