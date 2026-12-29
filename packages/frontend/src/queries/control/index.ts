import type { ColumnMetadataMap } from '@/lib/to-data-table';

import crmExtraction from './crm-extraction.dax?raw';
import crmSilver from './crm-silver.dax?raw';
import crmGold from './crm-gold.dax?raw';
import cisExtraction from './cis-extraction.dax?raw';
import cisSilver from './cis-silver.dax?raw';
import cisGold from './cis-gold.dax?raw';
import labsExtraction from './labs-extraction.dax?raw';
import labsSilver from './labs-silver.dax?raw';
import labsGold from './labs-gold.dax?raw';
import duplicatesExtraction from './duplicates-extraction.dax?raw';
import duplicatesSilver from './duplicates-silver.dax?raw';
import duplicatesGold from './duplicates-gold.dax?raw';

export type Stage = 'extraction' | 'silver' | 'gold';

export interface ControlQuery {
  id: string;
  label: string;
  stage: Stage;
  kind: 'summary' | 'duplicates';
  connection: 'controlcrm';
  query: string;
  columnMetadata: ColumnMetadataMap;
  tableName: string;
  definition: string;
}

function summary(
  id: string, label: string, stage: Stage, query: string, tableName: string,
  statusColumn: string, measure: string, volumeColumn: string, dateColumn: string,
): ControlQuery {
  return {
    id, label, stage, kind: 'summary', query, tableName, connection: 'controlcrm',
    definition: `BOs: [${measure}]. Volumen: suma de [${volumeColumn}]. Filtro: [${dateColumn}] desde 01/01/2026.${stage === 'gold' && !id.startsWith('labs') ? ` Source = ${id.startsWith('crm') ? 'CRM' : 'CIS'}.` : ''}`,
    columnMetadata: {
      [`${tableName}[${statusColumn}]`]: { name: 'Status', displayName: 'Estado' },
      '[BOs]': { name: 'BOs', displayName: 'BOs', format: '#,0' },
      '[Volume]': { name: 'Volume', displayName: 'Volumen', format: '#,0.00' },
    },
  };
}

function duplicates(
  stage: Stage, query: string, tableName: string, ovColumn: string, label: string,
): ControlQuery {
  return {
    id: `duplicates-${stage}`, label, stage, kind: 'duplicates', query, tableName,
    connection: 'controlcrm',
    definition: 'Tabla calculada del modelo: grupos de OV con más de una fila. Repeticiones cuenta filas, no oportunidades distintas. Sin filtro temporal adicional.',
    columnMetadata: {
      [`${tableName}[${ovColumn}]`]: { name: 'OvNumber', displayName: 'Número de OV' },
      [`${tableName}[Repeticiones]`]: {
        name: 'Repetitions', displayName: 'Repeticiones', format: '#,0', defaultAggregation: 'sum',
      },
    },
  };
}

export const controlGroups = {
  crm: [
    summary('crm-extraction', 'Extracción CRM', 'extraction', crmExtraction, 'Extracción_CRM', 'Estado OV', 'BOS_EXT_CRM_E&I', 'Volumen Ofertado total (€)', 'Fecha Oportunidad'),
    summary('crm-silver', 'SILVER CRM', 'silver', crmSilver, 'SILVER_CRM', 'Status_Name', 'BOs Silver CRM', 'ApplusParticipationAmount', 'OpportunityDate'),
    summary('crm-gold', 'GOLD CRM', 'gold', crmGold, 'GOLD_Fact_Opportunities_CRM_CIS', 'StatusDescription', 'BOs Gold', 'ParticipationAmount', 'OpportunityDate'),
  ],
  cis: [
    summary('cis-extraction', 'Extracción CIS', 'extraction', cisExtraction, 'Extracción_CIS', 'Actual Status', 'BOs Extracción CIS', 'Volume A+ €', 'Date Opportunity'),
    summary('cis-silver', 'SILVER CIS', 'silver', cisSilver, 'SILVER_CIS', 'Actual Status', 'BOs Silver CIS', 'Volume A+ €', 'Date Opportunity'),
    summary('cis-gold', 'GOLD CIS', 'gold', cisGold, 'GOLD_Fact_Opportunities_CRM_CIS', 'StatusDescription', 'BOs Gold', 'ParticipationAmount', 'OpportunityDate'),
  ],
  labs: [
    summary('labs-extraction', 'Extracción LABS', 'extraction', labsExtraction, 'Extracción_LABS', 'Status Reason', 'BOs_EXT_LABS', 'Total Amount (Base)', 'Created On'),
    summary('labs-silver', 'SILVER LABS', 'silver', labsSilver, 'SILVER_LABS', 'Status_Name_Labs', 'Opportunity_Distinct', 'TotalAmountBase', 'CreatedOn'),
    summary('labs-gold', 'GOLD LABS', 'gold', labsGold, 'GOLD_Fact_Opportunities LABS', 'StatusDescription', 'Opportunity_Gold_Dist', 'ParticipationAmountBase', 'CreatedOn'),
  ],
} satisfies Record<string, ControlQuery[]>;

export const duplicateQueries = [
  duplicates('extraction', duplicatesExtraction, 'Duplicados OvNumber CRM LABS', 'OV_Number', 'Extracción LABS'),
  duplicates('silver', duplicatesSilver, 'Duplicados OvNumber Silver Labs', 'OvNumber', 'SILVER LABS'),
  duplicates('gold', duplicatesGold, 'Duplicados OvNumber Gold Labs', 'OvNumber', 'GOLD LABS'),
];
