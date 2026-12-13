import { Badge } from '@mantine/core';
import { CORES_STATUS_LEAD, NOMES_STATUS_LEAD } from '../leads.schemas';

export function StatusLead({ status }: { status: keyof typeof NOMES_STATUS_LEAD }) {
  return (
    <Badge color={CORES_STATUS_LEAD[status]} variant="light" tt="none" style={{ flexShrink: 0 }}>
      {NOMES_STATUS_LEAD[status]}
    </Badge>
  );
}
