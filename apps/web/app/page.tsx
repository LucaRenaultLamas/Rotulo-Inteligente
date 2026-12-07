// Mostruário temporário dos componentes base (Task 5). Substituído pelo painel na Task 6.
import {
  Badge, Button, Card, CardActions, CardHeader, Checkbox, FieldRow, FilterTabs, Logo, Notice,
  Row, SectionTitle, SelectField, Steps, Table, TableLink, TextAreaField, TextField, TwoLine,
} from "@/components/ui";

export default function ComponentsShowcase() {
  return (
    <main style={{ display: "flex", gap: 20, padding: 32, alignItems: "flex-start" }}>
      <Card style={{ flex: 1 }}>
        <CardHeader title="Editar medicamento" aside={<Badge tone="success">Publicado</Badge>} />
        <SectionTitle>Identificação</SectionTitle>
        <FieldRow>
          <TextField label="Nome" defaultValue="Vitamina D3" />
          <SelectField label="Frequência" defaultValue="semana">
            <option value="semana">1x por semana</option>
          </SelectField>
        </FieldRow>
        <TextField label="CPF (opcional)" placeholder="000.000.000-00" hint="Só pedimos o necessário." />
        <TextAreaField label="Instruções" defaultValue="Tomar após o café da manhã." />
        <Checkbox defaultChecked>Tratar meus dados de saúde</Checkbox>
        <Checkbox>Compartilhar avisos com o cuidador</Checkbox>
        <Notice>Dica: grave a tag com o iPhone.</Notice>
        <Notice tone="warning">Esta posologia é diferente da padrão.</Notice>
        <CardActions>
          <Button variant="secondary">Cancelar</Button>
          <Button>Salvar alterações</Button>
        </CardActions>
      </Card>
      <Card flush style={{ flex: 1 }}>
        <div style={{ padding: "18px 18px 8px" }}>
          <FilterTabs label="Filtro" tabs={[{ label: "Todas (4)", href: "/", active: true }, { label: "Ativas (2)", href: "/x", active: false }]} />
        </div>
        <Table caption="Tags" head={<><th>Código</th><th>Medicamento</th><th>Status</th><th /></>}>
          <Row selected><td><TableLink href="/">8F3K-Q2X9-NM7T</TableLink></td><td><TwoLine primary="Vitamina D3" secondary="Colecalciferol 50.000 UI" /></td><td><Badge tone="info">Gerada</Badge></td><td /></Row>
          <Row><td>T7WD-2NPA-9QXE</td><td>Minoxidil 5%</td><td><Badge tone="warning">Gravada</Badge></td><td /></Row>
          <Row><td>K2M9-HV4R-ZC8B</td><td>Melatonina</td><td><Badge tone="success">Ativa</Badge></td><td /></Row>
          <Row><td>P8QA-6TYE-3JWU</td><td>Ômega 3</td><td><Badge tone="neutral">Posologia padrão</Badge> <Badge tone="danger">Pendente</Badge></td><td /></Row>
        </Table>
        <div style={{ padding: 22, background: "var(--color-surface-sidebar)" }}><Logo size="lg" /></div>
        <div style={{ padding: 22 }}><Steps done={2} items={["Cole o link.", "Encoste a tag.", "Trave a tag.", "Teste."]} /></div>
      </Card>
    </main>
  );
}
