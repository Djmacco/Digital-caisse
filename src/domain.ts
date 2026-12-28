export type SyncStatus = 'PENDING_SYNC' | 'SYNCED' | 'CONFLICT';
export type Caisse = { id: string; numero: number; date: string; noms: string; localites: string; sim: string; numeroAgent: string; cash: number; momo: number; total: number; decaissementCash: number; decaissementMomo: number; decaissements: number; soldeCash: number; soldeMomo: number; solde: number; observations: string; syncStatus: SyncStatus; updatedAt: string };
export type FloatRecord = { id: string; numero: number; date: string; noms: string; numeros: string; appro: number; versements: number; soldes: number; syncStatus: SyncStatus; updatedAt: string };
export const MANUAL_REPORT_MARKER='__MANUAL_REPORT_ROW__';
export const MANUAL_REPORT_CATEGORIES=['TABLEAU DES ENCOURS','DESTOCKAGE','ACHAT EVD','BANK','COMMISSIONS'] as const;
export const isManualReportRow=(row:Pick<Caisse,'sim'>)=>row.sim===MANUAL_REPORT_MARKER;
export const money = (n: number) => new Intl.NumberFormat('fr-FR').format(n).replace(/\u202f/g, ' ');
export const day = () => new Date().toISOString().slice(0, 10);

// Demo data is opt-in and never represents a real subscriber or an active paid license.
export const demoCaisse: Caisse[] = [
  {id:'demo-1',numero:1,date:'2026-09-28',noms:'REPORT',localites:'Agence centrale',sim:'COFFRE_PRINCIPAL',numeroAgent:'—',cash:4000000,momo:5000000,total:9000000,decaissementCash:0,decaissementMomo:0,decaissements:0,soldeCash:4000000,soldeMomo:5000000,solde:9000000,observations:'Solde initial de démonstration',syncStatus:'PENDING_SYNC',updatedAt:new Date().toISOString()},
  {id:'demo-2',numero:2,date:'2026-09-29',noms:'BABA',localites:'Maroua',sim:'MTN_PRO_01',numeroAgent:'699123456',cash:500000,momo:300000,total:800000,decaissementCash:0,decaissementMomo:0,decaissements:0,soldeCash:500000,soldeMomo:300000,solde:9800000,observations:'Exemple de démonstration',syncStatus:'PENDING_SYNC',updatedAt:new Date().toISOString()},
  {id:'demo-3',numero:3,date:'2026-09-30',noms:'ACHAT EVD',localites:'Douala',sim:'MTN_SERV_03',numeroAgent:'655001122',cash:0,momo:0,total:0,decaissementCash:0,decaissementMomo:0,decaissements:200000,soldeCash:0,soldeMomo:0,solde:9600000,observations:'Ancien décaissement non ventilé',syncStatus:'PENDING_SYNC',updatedAt:new Date().toISOString()},
];
export const demoFloat: FloatRecord[] = [{id:'demo-f1',numero:1,date:'2026-09-30',noms:'BABA',numeros:'699123456',appro:500000,versements:200000,soldes:300000,syncStatus:'PENDING_SYNC',updatedAt:new Date().toISOString()}];
